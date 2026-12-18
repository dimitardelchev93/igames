"""Decide whether the verified package of a merged pull request can be released unchanged.

The release workflow runs this on main before a deployment secret is in reach.
The answer is "promote" only when each link of this chain holds. Each fact
comes from Git on main or from a record that GitHub keeps about the run; a
name or a file that the pull request wrote is never the evidence.

1. The push is one commit on main that changes no workflow, no release script
   and no locked package.
2. That commit is the merge of exactly one pull request of this repository.
3. The newest run of the pull request check for the head of that pull request
   passed. An older green run never counts.
4. GitHub recorded the merge commit that the run tested. Git says that this
   commit has the earlier main revision and the head as its parents, and the
   same tree as main now. So a squash merge of a tested tree passes, and a
   run on an older main does not.
5. Each required job ran exactly one time in the newest attempt and passed.
   A rerun of only the failed jobs does not count.
6. That attempt made exactly one release package, while its package job ran.
7. The container test and each browser job recorded that they checked the
   SHA-256 of that same artifact and then tested it.

Every other case is "build": a fresh build and the full checks on main.
When main already holds a newer revision, the answer is "superseded": this
run checks and deploys nothing, and the run of the newer revision releases it.
"""
from concurrent.futures import ThreadPoolExecutor
import json
import os
import subprocess
import sys
import time
from typing import NamedTuple, Optional
import urllib.parse
import urllib.request

from release_candidate import (CHECKS_WORKFLOW, DIGEST, OPTIONAL_JOBS, PACKAGE_JOB, PACKAGE_NAME, REVISION,
                               TESTED_NOTICE_TITLE, VERIFY_WORKFLOW, called, package_consumers, package_name,
                               required_jobs, tested_notice)

MAIN_REF = 'refs/heads/main'
PIPELINE_PREFIXES = ('.github/', 'infra/')
LOCKFILE = 'yarn.lock'
CHECK_SCOPE = 'critical'
MAX_PACKAGE_BYTES = 256 * 1024 * 1024


class Push(NamedTuple):
    """Facts about the pushed revision, read from the event and from Git on main."""
    repository: str
    event_name: str
    ref: str
    sha: str
    before: str
    parents: tuple
    tree: str
    changed_paths: tuple


class Decision(NamedTuple):
    mode: str
    reason: str
    pull_request: Optional[int] = None
    run_id: Optional[int] = None
    run_attempt: Optional[int] = None
    merge_commit: Optional[str] = None
    artifact_id: Optional[int] = None
    artifact_name: Optional[str] = None
    digest: Optional[str] = None


def build(reason):
    return Decision('build', reason)


def check_push(push):
    """A reason to build, or None when the push is one merge commit that leaves the pipeline as it was."""
    if push.event_name != 'push' or push.ref != MAIN_REF:
        return 'not_a_push_to_main'
    if not all(REVISION.fullmatch(value or '') for value in (push.sha, push.before, push.tree)):
        return 'unreadable_revision'
    if not push.parents or push.parents[0] != push.before:
        return 'not_one_merge_commit'
    if not push.changed_paths:
        return 'empty_change'
    if any(path.startswith(PIPELINE_PREFIXES) for path in push.changed_paths):
        return 'pipeline_changed'
    if LOCKFILE in push.changed_paths:
        # A change of the locked packages gets the full set of the browser tests, not only the critical set.
        return 'dependencies_changed'
    return None


def select_pull_request(pulls, push):
    """The one merged pull request of this repository that this commit merges, or a reason to build."""
    merged = [pull for pull in pulls
              if pull.get('merged_at') and pull.get('merge_commit_sha') == push.sha
              and (pull.get('base') or {}).get('ref') == 'main']
    if len(merged) != 1:
        return None, 'no_merged_pull_request' if not merged else 'more_than_one_pull_request'
    pull = merged[0]
    base_repo = (pull.get('base') or {}).get('repo') or {}
    head_repo = (pull.get('head') or {}).get('repo') or {}
    if base_repo.get('full_name') != push.repository or not isinstance(base_repo.get('id'), int):
        return None, 'unexpected_base_repository'
    if head_repo.get('id') != base_repo['id']:
        return None, 'pull_request_from_a_fork'
    if not REVISION.fullmatch((pull.get('head') or {}).get('sha') or '') or not isinstance(pull.get('number'), int):
        return None, 'unreadable_revision'
    return pull, None


def latest_check(runs, repository_id, head_sha):
    """The run of the pull request check for this head whose newest attempt started last, when it passed.

    No other run is read. A rerun of an older run is newer than a later run
    that passed before it, so its result counts.
    """
    applicable = [run for run in runs
                  if run.get('event') == 'pull_request' and run.get('path') == VERIFY_WORKFLOW
                  and run.get('head_sha') == head_sha and isinstance(run.get('id'), int)]
    if not applicable:
        return None, 'no_check_for_this_head'
    if not all(run.get('run_started_at') for run in applicable):
        return None, 'latest_check_did_not_pass'
    run = max(applicable, key=lambda candidate: (candidate['run_started_at'], candidate.get('created_at') or '',
                                                 candidate['id']))
    if ((run.get('repository') or {}).get('id') != repository_id
            or (run.get('head_repository') or {}).get('id') != repository_id):
        return None, 'check_of_another_repository'
    if (run.get('status') != 'completed' or run.get('conclusion') != 'success'
            or not isinstance(run.get('run_attempt'), int) or not run.get('run_started_at')):
        return None, 'latest_check_did_not_pass'
    return run, None


def tested_commit(run, repository, number):
    """The merge commit that the run tested: GitHub records it for the checks workflow that the run called."""
    referenced = run.get('referenced_workflows') or []
    prefix = '%s/%s@' % (repository, CHECKS_WORKFLOW)
    if len(referenced) != 1 or not (referenced[0].get('path') or '').startswith(prefix):
        return None
    sha = referenced[0].get('sha')
    if not REVISION.fullmatch(sha or '') or referenced[0].get('ref') != 'refs/pull/%d/merge' % number:
        return None
    return sha


def check_tested_commit(commit, sha, push, head_sha):
    """A reason to build, or None when the tested commit merges this head into the earlier main, as main is now."""
    parents = [parent.get('sha') for parent in commit.get('parents') or []]
    if commit.get('sha') != sha or len(parents) != 2 or parents[1] != head_sha:
        return 'unexpected_merge_commit'
    if parents[0] != push.before:
        return 'stale_base'
    if (commit.get('tree') or {}).get('sha') != push.tree:
        return 'tree_changed'
    return None


def check_jobs(jobs, run):
    """Each required job by its exact name, or a reason to build.

    Each required job is there one time, ran in this attempt and passed. A
    job that an earlier attempt ran is a partial rerun. Only a known optional
    job can be skipped, and no other job can be there.
    """
    required = required_jobs(CHECK_SCOPE)
    by_name = {}
    for job in jobs:
        by_name.setdefault(job.get('name'), []).append(job)
    for name in required:
        found = by_name.get(name, [])
        if len(found) != 1 or not isinstance(found[0].get('id'), int):
            return None, 'required_job_missing_or_repeated'
        job = found[0]
        if job.get('run_attempt') != run['run_attempt'] or (job.get('started_at') or '') < run['run_started_at']:
            return None, 'partial_rerun'
        if job.get('status') != 'completed' or job.get('conclusion') != 'success' or not job.get('completed_at'):
            return None, 'required_job_did_not_pass'
    for name, found in by_name.items():
        if name in required:
            continue
        if name not in OPTIONAL_JOBS:
            return None, 'unexpected_job'
        if any(job.get('status') != 'completed' or job.get('conclusion') not in ('skipped', 'success')
               for job in found):
            return None, 'optional_job_did_not_pass'
    return {name: by_name[name][0] for name in required}, None


def select_package(artifacts, run, push, head_sha, package_job):
    """The one release package that this attempt made while its package job ran, or a reason to build."""
    packages = [artifact for artifact in artifacts
                if PACKAGE_NAME.fullmatch(artifact.get('name') or '')
                and (artifact.get('created_at') or '') >= run['run_started_at']]
    if len(packages) != 1:
        return None, 'no_single_package_in_this_attempt'
    artifact = packages[0]
    if artifact['name'] != package_name(push.tree, run['run_attempt']):
        return None, 'misleading_artifact_name'
    source = artifact.get('workflow_run') or {}
    size = artifact.get('size_in_bytes')
    if (artifact.get('expired') is not False or not DIGEST.fullmatch(artifact.get('digest') or '')
            or not isinstance(artifact.get('id'), int) or not isinstance(size, int)
            or not 0 < size <= MAX_PACKAGE_BYTES):
        return None, 'package_not_usable'
    if source.get('id') != run['id'] or source.get('head_sha') != head_sha:
        return None, 'package_of_another_run'
    if not package_job['started_at'] <= artifact['created_at'] <= package_job['completed_at']:
        return None, 'package_not_from_the_package_job'
    return artifact, None


def consumed(annotations, artifact_id, digest):
    """The job recorded one time which package it tested, and it is this artifact with this SHA-256."""
    tested = [annotation.get('message') for annotation in annotations
              if annotation.get('title') == TESTED_NOTICE_TITLE]
    return tested == [tested_notice(artifact_id, digest)]


def decide(push, api):
    """Follow the chain from the pushed commit to the package. The first gap ends in a fresh build."""
    reason = check_push(push)
    if reason:
        return build(reason)
    pull, reason = select_pull_request(api.pulls_of_commit(push.sha), push)
    if reason:
        return build(reason)
    repository_id = pull['base']['repo']['id']
    head_sha = pull['head']['sha']
    run, reason = latest_check(api.check_runs_of_head(head_sha), repository_id, head_sha)
    if reason:
        return build(reason)
    merge_commit = tested_commit(run, push.repository, pull['number'])
    if not merge_commit:
        return build('no_record_of_the_tested_commit')
    reason = check_tested_commit(api.commit(merge_commit), merge_commit, push, head_sha)
    if reason:
        return build(reason)
    jobs, reason = check_jobs(api.jobs_of_attempt(run['id'], run['run_attempt']), run)
    if reason:
        return build(reason)
    artifact, reason = select_package(api.artifacts_of_run(run['id']), run, push, head_sha, jobs[called(PACKAGE_JOB)])
    if reason:
        return build(reason)
    digest = DIGEST.fullmatch(artifact['digest']).group(1)
    consumers = [jobs[name]['id'] for name in package_consumers(CHECK_SCOPE)]
    with ThreadPoolExecutor(max_workers=8) as pool:
        records = list(pool.map(api.annotations_of_job, consumers))
    if not all(consumed(annotations, artifact['id'], digest) for annotations in records):
        return build('a_check_did_not_test_this_package')
    return Decision('promote', 'verified_package', pull['number'], run['id'], run['run_attempt'], merge_commit,
                    artifact['id'], artifact['name'], digest)


def select(push, api):
    """The decision for a revision that is still the newest on main, before and after the evidence is read."""
    if api.main_revision() != push.sha:
        return Decision('superseded', 'main_moved')
    decision = decide(push, api)
    if api.main_revision() != push.sha:
        return Decision('superseded', 'main_moved')
    return decision


class GitHub:
    """Read-only calls to the GitHub API with the token of the job."""

    def __init__(self, repository, token, api_url='https://api.github.com'):
        self.base = '%s/repos/%s' % (api_url.rstrip('/'), repository)
        self.token = token

    def get(self, path, **query):
        url = self.base + path + ('?' + urllib.parse.urlencode(query) if query else '')
        request = urllib.request.Request(url, headers={
            'Accept': 'application/vnd.github+json',
            'Authorization': 'Bearer ' + self.token,
            'X-GitHub-Api-Version': '2022-11-28',
            'User-Agent': 'igames-release-selection',
        })
        with urllib.request.urlopen(request, timeout=20) as response:
            return json.load(response)

    def whole_list(self, path, key, **query):
        """One page of at most 100 entries. A longer list is not read in part: that is a doubt."""
        answer = self.get(path, per_page=100, **query)
        entries = answer if key is None else answer.get(key, [])
        if len(entries) >= 100 or (key is not None and answer.get('total_count', len(entries)) != len(entries)):
            raise ValueError('The list %s is longer than one page' % path)
        return entries

    def main_revision(self):
        return self.get('/git/ref/heads/main')['object']['sha']

    def pulls_of_commit(self, sha):
        # The pull request can lag behind the push by a moment, so an empty answer gets two more reads.
        for attempt in range(3):
            pulls = self.whole_list('/commits/%s/pulls' % sha, None)
            if pulls or attempt == 2:
                return pulls
            time.sleep(2)

    def check_runs_of_head(self, head_sha):
        """Each run of the pull request check for this head, with the full record of each."""
        runs = self.whole_list('/actions/workflows/verify.yml/runs', 'workflow_runs', event='pull_request',
                               head_sha=head_sha)
        return [self.get('/actions/runs/%d' % run['id']) for run in runs]

    def commit(self, sha):
        return self.get('/git/commits/%s' % sha)

    def artifacts_of_run(self, run_id):
        return self.whole_list('/actions/runs/%d/artifacts' % run_id, 'artifacts')

    def jobs_of_attempt(self, run_id, attempt):
        return self.whole_list('/actions/runs/%d/attempts/%d/jobs' % (run_id, attempt), 'jobs')

    def annotations_of_job(self, job_id):
        return self.whole_list('/check-runs/%d/annotations' % job_id, None)


def git(*arguments):
    return subprocess.run(('git',) + arguments, check=True, capture_output=True, text=True).stdout


def read_push(environment):
    """The event comes from the file that GitHub wrote; the tree, the parents and the paths from Git."""
    with open(environment['GITHUB_EVENT_PATH'], encoding='utf-8') as source:
        event = json.load(source)
    sha = environment['GITHUB_SHA']
    parents = tuple(git('rev-list', '--parents', '-n', '1', sha).split()[1:])
    paths = ()
    if parents:
        paths = tuple(path for path in git('diff', '--no-renames', '--name-only', '-z',
                                           parents[0], sha).split('\0') if path)
    return Push(environment['GITHUB_REPOSITORY'], environment.get('GITHUB_EVENT_NAME', ''),
                environment.get('GITHUB_REF', ''), sha, str(event.get('before') or ''), parents,
                git('rev-parse', sha + '^{tree}').strip(), paths)


def main():
    environment = os.environ
    try:
        push = read_push(environment)
        decision = select(push, GitHub(environment['GITHUB_REPOSITORY'], environment['GH_TOKEN'],
                                       environment.get('GITHUB_API_URL', 'https://api.github.com')))
    except Exception as error:  # pylint: disable=broad-except
        # A fact that cannot be read is a doubt, and so is a fault of this script. A doubt means a fresh build.
        print('Evidence could not be read: %s' % type(error).__name__, file=sys.stderr)
        decision = build('evidence_not_readable')
    outputs = {
        'mode': decision.mode,
        'reason': decision.reason,
        'pull-request': decision.pull_request or '',
        'run-id': decision.run_id or '',
        'run-attempt': decision.run_attempt or '',
        'merge-commit': decision.merge_commit or '',
        'artifact-id': decision.artifact_id or '',
        'artifact-name': decision.artifact_name or '',
        'digest': decision.digest or '',
    }
    with open(environment.get('GITHUB_OUTPUT') or os.devnull, 'a', encoding='utf-8') as target:
        for name, value in outputs.items():
            target.write('%s=%s\n' % (name, value))
    print('Release path: %s (%s)' % (decision.mode, decision.reason))


if __name__ == '__main__':
    main()
