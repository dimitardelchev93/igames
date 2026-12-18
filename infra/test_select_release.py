"""Each case of the release decision: a clean promotion, and a fresh build for each gap in the evidence."""
import copy
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest import mock
import urllib.error

from release_candidate import (CONTAINER_JOB, DOCUMENTS_JOB, GALLERY_JOB, PACKAGE_JOB, PLAN_JOB, QUALITY_JOB,
                               RESULT_JOB, TESTED_NOTICE_TITLE, called, gallery_name, package_consumers,
                               package_name, required_jobs, tested_notice)
import select_release
from select_release import Push, decide, select

REPOSITORY = 'owner/igames'
REPOSITORY_ID = 7001
NUMBER = 31
MAIN_BEFORE = 'a' * 40
MERGE_COMMIT_ON_MAIN = 'b' * 40
HEAD = 'c' * 40
TREE = 'd' * 40
OTHER_TREE = 'e' * 40
TESTED_MERGE = '1' * 40
OLDER_MAIN = '2' * 40
DIGEST = 'f' * 64
RUN_ID = 501
ARTIFACT_ID = 9001
REQUIRED = required_jobs('critical')
CONSUMERS = package_consumers('critical')
MIDDLE_PART = called('Browser tests (firefox, 3 of 6)')

RUN_STARTED = '2026-12-18T03:00:00Z'
JOBS_STARTED = '2026-12-18T03:00:10Z'
PACKAGE_CREATED = '2026-12-18T03:00:40Z'
JOBS_COMPLETED = '2026-12-18T03:01:50Z'
EARLIER_RUN_STARTED = '2026-12-18T02:50:00Z'
LATER_RUN_STARTED = '2026-12-18T03:05:00Z'
RERUN_STARTED = '2026-12-18T03:10:00Z'
RERUN_JOBS_STARTED = '2026-12-18T03:10:10Z'
RERUN_PACKAGE_CREATED = '2026-12-18T03:10:40Z'
RERUN_JOBS_COMPLETED = '2026-12-18T03:11:50Z'


def push(**changes):
    facts = dict(repository=REPOSITORY, event_name='push', ref='refs/heads/main', sha=MERGE_COMMIT_ON_MAIN,
                 before=MAIN_BEFORE, parents=(MAIN_BEFORE,), tree=TREE,
                 changed_paths=('src/features/games/components/GamesHeading.tsx', 'README.md'))
    facts.update(changes)
    return Push(**facts)


def pull_request(**changes):
    pull = {
        'number': NUMBER, 'merged_at': '2026-12-18T03:07:00Z', 'merge_commit_sha': MERGE_COMMIT_ON_MAIN,
        'base': {'ref': 'main', 'repo': {'id': REPOSITORY_ID, 'full_name': REPOSITORY}},
        'head': {'sha': HEAD, 'repo': {'id': REPOSITORY_ID, 'full_name': REPOSITORY}},
    }
    pull.update(changes)
    return pull


def referenced(sha=TESTED_MERGE, **changes):
    entry = {'path': '%s/.github/workflows/checks.yml@%s' % (REPOSITORY, sha), 'sha': sha,
             'ref': 'refs/pull/%d/merge' % NUMBER}
    entry.update(changes)
    return entry


def check_run(**changes):
    run = {
        'id': RUN_ID, 'run_attempt': 1, 'event': 'pull_request', 'path': '.github/workflows/verify.yml',
        'status': 'completed', 'conclusion': 'success', 'head_sha': HEAD, 'created_at': RUN_STARTED,
        'run_started_at': RUN_STARTED, 'repository': {'id': REPOSITORY_ID}, 'head_repository': {'id': REPOSITORY_ID},
        'referenced_workflows': [referenced()],
    }
    run.update(changes)
    return run


def tested_commit(**changes):
    commit = {'sha': TESTED_MERGE, 'tree': {'sha': TREE}, 'parents': [{'sha': MAIN_BEFORE}, {'sha': HEAD}]}
    commit.update(changes)
    return commit


def job_id(name):
    return 70000 + REQUIRED.index(name)


def job(name, attempt=1, started=JOBS_STARTED, completed=JOBS_COMPLETED, **changes):
    result = {'id': job_id(name) if name in REQUIRED else 79999, 'name': name, 'status': 'completed',
              'conclusion': 'success', 'run_attempt': attempt, 'started_at': started, 'completed_at': completed}
    result.update(changes)
    return result


def passed_jobs(attempt=1, started=JOBS_STARTED, completed=JOBS_COMPLETED, **changes):
    """Each required job passed in this attempt, and the documents job did not run. `changes` maps a name to fields."""
    jobs = [job(name, attempt, started, completed) for name in REQUIRED]
    jobs.append(job(DOCUMENTS_JOB, attempt, started, completed, conclusion='skipped'))
    for entry in jobs:
        entry.update(changes.get(entry['name'], {}))
    return jobs


def without(jobs, name):
    return [entry for entry in jobs if entry['name'] != name]


def package(tree=TREE, attempt=1, created=PACKAGE_CREATED, **changes):
    artifact = {
        'id': ARTIFACT_ID + attempt - 1, 'name': package_name(tree, attempt), 'size_in_bytes': 20_228_371,
        'expired': False, 'digest': 'sha256:' + DIGEST, 'created_at': created,
        'workflow_run': {'id': RUN_ID, 'head_sha': HEAD},
    }
    artifact.update(changes)
    return artifact


def gallery(attempt=1, created=PACKAGE_CREATED):
    return {'id': 9900 + attempt, 'name': gallery_name(TREE, attempt), 'size_in_bytes': 3_421_688, 'expired': False,
            'digest': 'sha256:' + '9' * 64, 'created_at': created, 'workflow_run': {'id': RUN_ID, 'head_sha': HEAD}}


def notice(artifact_id=ARTIFACT_ID, digest=DIGEST):
    return {'annotation_level': 'notice', 'title': TESTED_NOTICE_TITLE, 'message': tested_notice(artifact_id, digest)}


class Evidence:
    """The records of GitHub for one case. Each consumer job recorded the default package unless a case says other."""

    def __init__(self, pulls=None, runs=None, commits=None, artifacts=None, jobs=None, annotations=None):
        self.pulls = [pull_request()] if pulls is None else pulls
        self.runs = [check_run()] if runs is None else runs
        self.commits = {TESTED_MERGE: tested_commit()} if commits is None else commits
        self.artifacts = {RUN_ID: [package(), gallery()]} if artifacts is None else artifacts
        self.jobs = {(RUN_ID, 1): passed_jobs()} if jobs is None else jobs
        self.annotations = {} if annotations is None else annotations
        self.default_notice = [notice()]
        self.read_annotations = []
        self.main_revisions = []
        self.read_pulls = 0

    def main_revision(self):
        """The revision of main at each read: the listed ones in turn, then the pushed revision."""
        return self.main_revisions.pop(0) if self.main_revisions else MERGE_COMMIT_ON_MAIN

    def pulls_of_commit(self, sha):
        self.read_pulls += 1
        return copy.deepcopy(self.pulls) if sha == MERGE_COMMIT_ON_MAIN else []

    def check_runs_of_head(self, head_sha):
        return copy.deepcopy(self.runs) if head_sha == HEAD else []

    def commit(self, sha):
        return copy.deepcopy(self.commits[sha])

    def artifacts_of_run(self, run_id):
        return copy.deepcopy(self.artifacts.get(run_id, []))

    def jobs_of_attempt(self, run_id, attempt):
        return copy.deepcopy(self.jobs.get((run_id, attempt), []))

    def annotations_of_job(self, identifier):
        self.read_annotations.append(identifier)
        return copy.deepcopy(self.annotations.get(identifier, self.default_notice))


def complete_rerun(**evidence):
    """Attempt 2 ran each job again and made its own package; the package of attempt 1 is still there."""
    facts = dict(
        runs=[check_run(run_attempt=2, run_started_at=RERUN_STARTED)],
        jobs={(RUN_ID, 1): passed_jobs(), (RUN_ID, 2): passed_jobs(2, RERUN_JOBS_STARTED, RERUN_JOBS_COMPLETED)},
        artifacts={RUN_ID: [package(attempt=1), gallery(1), package(attempt=2, created=RERUN_PACKAGE_CREATED),
                            gallery(2, RERUN_PACKAGE_CREATED)]})
    facts.update(evidence)
    evidence_of_rerun = Evidence(**facts)
    evidence_of_rerun.default_notice = [notice(ARTIFACT_ID + 1)]
    return evidence_of_rerun


class Promotion(unittest.TestCase):
    def test_a_squash_merge_with_the_tested_tree_promotes_the_package_of_its_check(self):
        evidence = Evidence()
        decision = decide(push(), evidence)
        self.assertEqual((decision.mode, decision.reason), ('promote', 'verified_package'))
        self.assertEqual((decision.pull_request, decision.run_id, decision.run_attempt), (NUMBER, RUN_ID, 1))
        self.assertEqual(decision.merge_commit, TESTED_MERGE)
        self.assertEqual((decision.artifact_id, decision.digest), (ARTIFACT_ID, DIGEST))
        self.assertEqual(decision.artifact_name, package_name(TREE, 1))
        self.assertEqual(sorted(evidence.read_annotations), sorted(job_id(name) for name in CONSUMERS))

    def test_a_merge_commit_with_the_tested_tree_promotes_too(self):
        self.assertEqual(decide(push(parents=(MAIN_BEFORE, HEAD)), Evidence()).mode, 'promote')

    def test_a_complete_rerun_promotes_its_own_package(self):
        decision = decide(push(), complete_rerun())
        self.assertEqual((decision.mode, decision.run_attempt, decision.artifact_id), ('promote', 2, ARTIFACT_ID + 1))
        self.assertEqual(decision.artifact_name, package_name(TREE, 2))

    def test_the_newest_run_counts_when_an_older_run_failed(self):
        older = check_run(id=RUN_ID - 1, created_at=EARLIER_RUN_STARTED, run_started_at=EARLIER_RUN_STARTED,
                          conclusion='failure')
        self.assertEqual(decide(push(), Evidence(runs=[older, check_run()])).run_id, RUN_ID)

    def test_a_revision_that_is_still_the_newest_on_main_keeps_its_decision(self):
        evidence = Evidence()
        self.assertEqual(select(push(), evidence), decide(push(), Evidence()))
        self.assertEqual(select(push(changed_paths=('infra/deploy.py',)), Evidence()).reason, 'pipeline_changed')

    def test_a_documents_job_that_ran_and_passed_is_no_gap(self):
        jobs = passed_jobs(**{DOCUMENTS_JOB: {'conclusion': 'success'}})
        self.assertEqual(decide(push(), Evidence(jobs={(RUN_ID, 1): jobs})).mode, 'promote')
        self.assertEqual(decide(push(), Evidence(jobs={(RUN_ID, 1): without(passed_jobs(), DOCUMENTS_JOB)})).mode,
                         'promote')

    def test_a_change_of_package_scripts_without_the_lockfile_promotes(self):
        self.assertEqual(decide(push(changed_paths=('package.json',)), Evidence()).mode, 'promote')


class FreshBuild(unittest.TestCase):
    def reason(self, facts=None, evidence=None, **records):
        decision = decide(facts or push(), evidence or Evidence(**records))
        self.assertEqual(decision.mode, 'build')
        self.assertIsNone(decision.artifact_id)
        return decision.reason

    def test_a_manual_run_and_another_branch_build(self):
        self.assertEqual(self.reason(push(event_name='workflow_dispatch')), 'not_a_push_to_main')
        self.assertEqual(self.reason(push(ref='refs/heads/other')), 'not_a_push_to_main')

    def test_a_push_of_more_than_one_commit_builds(self):
        self.assertEqual(self.reason(push(parents=('9' * 40,))), 'not_one_merge_commit')
        self.assertEqual(self.reason(push(parents=())), 'not_one_merge_commit')

    def test_a_revision_that_is_not_a_full_hash_builds(self):
        self.assertEqual(self.reason(push(before='')), 'unreadable_revision')
        self.assertEqual(self.reason(push(tree='main')), 'unreadable_revision')

    def test_a_change_of_the_workflows_or_of_the_release_scripts_builds(self):
        for path in ('.github/workflows/verify.yml', '.github/actions/setup/action.yml', 'infra/package.sh',
                     'infra/release_candidate.py'):
            self.assertEqual(self.reason(push(changed_paths=('src/app/page.tsx', path))), 'pipeline_changed')
        self.assertEqual(self.reason(push(changed_paths=())), 'empty_change')

    def test_a_change_of_the_locked_packages_builds(self):
        self.assertEqual(self.reason(push(changed_paths=('package.json', 'yarn.lock'))), 'dependencies_changed')

    def test_a_direct_push_has_no_merged_pull_request(self):
        other_base = {'ref': 'release', 'repo': {'id': REPOSITORY_ID, 'full_name': REPOSITORY}}
        for pulls in ([], [pull_request(merged_at=None)], [pull_request(merge_commit_sha='3' * 40)],
                      [pull_request(base=other_base)]):
            self.assertEqual(self.reason(pulls=pulls), 'no_merged_pull_request')

    def test_two_pull_requests_for_one_commit_build(self):
        self.assertEqual(self.reason(pulls=[pull_request(), pull_request(number=32)]), 'more_than_one_pull_request')

    def test_a_pull_request_from_a_fork_builds(self):
        fork = pull_request(head={'sha': HEAD, 'repo': {'id': 7002, 'full_name': 'visitor/igames'}})
        self.assertEqual(self.reason(pulls=[fork]), 'pull_request_from_a_fork')
        self.assertEqual(self.reason(pulls=[pull_request(head={'sha': HEAD, 'repo': None})]), 'pull_request_from_a_fork')

    def test_a_pull_request_of_another_repository_builds(self):
        other = {'ref': 'main', 'repo': {'id': REPOSITORY_ID, 'full_name': 'owner/other'}}
        self.assertEqual(self.reason(pulls=[pull_request(base=other)]), 'unexpected_base_repository')

    def test_a_head_without_a_run_of_the_pull_request_check_builds(self):
        for runs in ([], [check_run(head_sha='4' * 40)], [check_run(event='workflow_dispatch')],
                     [check_run(path='.github/workflows/other.yml')], [check_run(id='501')]):
            self.assertEqual(self.reason(runs=runs), 'no_check_for_this_head')

    def test_a_newer_run_that_did_not_pass_hides_an_older_green_run(self):
        """The older run passed and holds a good package. It is never read."""
        for change in ({'conclusion': 'failure'}, {'conclusion': 'cancelled'},
                       {'status': 'in_progress', 'conclusion': None}, {'run_started_at': None}):
            newer = check_run(**{'id': RUN_ID + 1, 'created_at': LATER_RUN_STARTED,
                                 'run_started_at': LATER_RUN_STARTED, **change})
            with self.subTest(change=change):
                evidence = Evidence(runs=[check_run(), newer])
                self.assertEqual(self.reason(evidence=evidence), 'latest_check_did_not_pass')
                self.assertEqual(evidence.read_annotations, [])

    def test_a_later_rerun_of_an_older_run_hides_the_run_that_passed_before_it(self):
        """The older run was made first, but its second attempt started after the green run. It is the newest."""
        for change in ({'conclusion': 'failure'}, {'status': 'in_progress', 'conclusion': None}):
            rerun = check_run(id=RUN_ID - 1, created_at=EARLIER_RUN_STARTED, run_started_at=LATER_RUN_STARTED,
                              run_attempt=2, **change)
            with self.subTest(change=change):
                evidence = Evidence(runs=[rerun, check_run()])
                self.assertEqual(self.reason(evidence=evidence), 'latest_check_did_not_pass')
                self.assertEqual(evidence.read_annotations, [])

    def test_a_later_rerun_of_an_older_run_that_passed_is_the_run_that_is_read(self):
        rerun = check_run(id=RUN_ID - 1, created_at=EARLIER_RUN_STARTED, run_started_at=LATER_RUN_STARTED,
                          run_attempt=2)
        run, reason = select_release.latest_check([rerun, check_run()], REPOSITORY_ID, HEAD)
        self.assertEqual((run['id'], run['run_attempt'], reason), (RUN_ID - 1, 2, None))

    def test_a_run_of_another_repository_builds(self):
        for change in ({'head_repository': {'id': 7002}}, {'repository': {'id': 7002}}, {'head_repository': None}):
            self.assertEqual(self.reason(runs=[check_run(**change)]), 'check_of_another_repository')

    def test_a_run_without_a_record_of_the_tested_commit_builds(self):
        other_workflow = referenced(path='%s/.github/workflows/other.yml@%s' % (REPOSITORY, TESTED_MERGE))
        other_repository = referenced(path='visitor/igames/.github/workflows/checks.yml@%s' % TESTED_MERGE)
        for records in (None, [], [referenced(), referenced()], [referenced(), other_workflow], [other_workflow],
                        [other_repository], [referenced(ref='refs/pull/32/merge')], [referenced(ref='refs/heads/main')],
                        [referenced(sha='main')], [referenced(sha=None)]):
            with self.subTest(records=records):
                self.assertEqual(self.reason(runs=[check_run(referenced_workflows=records)]),
                                 'no_record_of_the_tested_commit')

    def test_a_run_on_an_older_main_is_a_stale_base(self):
        stale = tested_commit(parents=[{'sha': OLDER_MAIN}, {'sha': HEAD}])
        self.assertEqual(self.reason(commits={TESTED_MERGE: stale}), 'stale_base')

    def test_a_stale_base_builds_even_when_the_trees_are_equal_and_the_name_fits(self):
        stale = tested_commit(parents=[{'sha': OLDER_MAIN}, {'sha': HEAD}], tree={'sha': TREE})
        self.assertEqual(self.reason(commits={TESTED_MERGE: stale}, artifacts={RUN_ID: [package(tree=TREE)]}),
                         'stale_base')

    def test_a_package_named_for_the_tree_of_main_does_not_count_when_the_run_tested_another_tree(self):
        """The name of the artifact says the tree of main. Git says that the run tested another tree."""
        other = tested_commit(tree={'sha': OTHER_TREE})
        self.assertEqual(self.reason(commits={TESTED_MERGE: other}, artifacts={RUN_ID: [package(tree=TREE)]}),
                         'tree_changed')

    def test_a_second_merge_right_after_the_first_tested_another_base(self):
        second = push(before='5' * 40, parents=('5' * 40,), tree=OTHER_TREE)
        self.assertEqual(self.reason(second), 'stale_base')

    def test_a_tested_commit_that_is_not_the_merge_of_this_head_builds(self):
        for change in ({'parents': [{'sha': MAIN_BEFORE}, {'sha': '6' * 40}]}, {'parents': [{'sha': MAIN_BEFORE}]},
                       {'parents': [{'sha': HEAD}, {'sha': MAIN_BEFORE}]}, {'parents': []}, {'sha': '7' * 40}):
            with self.subTest(change=change):
                self.assertEqual(self.reason(commits={TESTED_MERGE: tested_commit(**change)}),
                                 'unexpected_merge_commit')

    def test_a_package_with_a_name_for_another_tree_or_attempt_is_misleading(self):
        for artifact in (package(tree=OTHER_TREE), package(attempt=2, id=ARTIFACT_ID)):
            self.assertEqual(self.reason(artifacts={RUN_ID: [artifact]}), 'misleading_artifact_name')

    def test_a_rerun_of_only_the_failed_jobs_builds(self):
        """Attempt 2 ran one browser job again. The package and the other checks are from attempt 1."""
        mixed = passed_jobs()
        for entry in mixed:
            if entry['name'] == MIDDLE_PART:
                entry.update(run_attempt=2, started_at=RERUN_JOBS_STARTED, completed_at=RERUN_JOBS_COMPLETED)
        evidence = Evidence(runs=[check_run(run_attempt=2, run_started_at=RERUN_STARTED)],
                            jobs={(RUN_ID, 1): passed_jobs(), (RUN_ID, 2): mixed})
        self.assertEqual(self.reason(evidence=evidence), 'partial_rerun')

    def test_a_job_of_an_earlier_attempt_under_the_number_of_the_newest_attempt_builds(self):
        """The times of the jobs say that they ran before the newest attempt started."""
        early = passed_jobs(2, JOBS_STARTED, JOBS_COMPLETED)
        evidence = Evidence(runs=[check_run(run_attempt=2, run_started_at=RERUN_STARTED)], jobs={(RUN_ID, 2): early})
        self.assertEqual(self.reason(evidence=evidence), 'partial_rerun')

    def test_a_complete_rerun_does_not_use_the_package_of_the_first_attempt(self):
        only_first = {RUN_ID: [package(attempt=1), gallery(1)]}
        self.assertEqual(self.reason(evidence=complete_rerun(artifacts=only_first)),
                         'no_single_package_in_this_attempt')

    def test_a_missing_middle_part_of_one_browser_builds(self):
        self.assertIn(MIDDLE_PART, REQUIRED)
        self.assertEqual(self.reason(jobs={(RUN_ID, 1): without(passed_jobs(), MIDDLE_PART)}),
                         'required_job_missing_or_repeated')

    def test_each_required_job_must_be_there_exactly_one_time(self):
        self.assertEqual(len(REQUIRED), len(set(REQUIRED)))
        for name in REQUIRED:
            with self.subTest(missing=name):
                self.assertEqual(self.reason(jobs={(RUN_ID, 1): without(passed_jobs(), name)}),
                                 'required_job_missing_or_repeated')
            with self.subTest(repeated=name):
                self.assertEqual(self.reason(jobs={(RUN_ID, 1): passed_jobs() + [job(name)]}),
                                 'required_job_missing_or_repeated')
        self.assertEqual(self.reason(jobs={(RUN_ID, 1): []}), 'required_job_missing_or_repeated')

    def test_each_required_job_must_pass(self):
        for name in REQUIRED:
            for change in ({'conclusion': 'failure'}, {'conclusion': 'cancelled'}, {'conclusion': 'skipped'},
                           {'conclusion': 'timed_out'}, {'status': 'in_progress', 'conclusion': None}):
                with self.subTest(name=name, change=change):
                    self.assertEqual(self.reason(jobs={(RUN_ID, 1): passed_jobs(**{name: change})}),
                                     'required_job_did_not_pass')

    def test_the_required_jobs_are_the_plan_the_builds_the_checks_each_browser_part_and_the_result(self):
        self.assertEqual(REQUIRED[:5], [PLAN_JOB, called(PACKAGE_JOB), called(GALLERY_JOB), called(QUALITY_JOB),
                                        called(CONTAINER_JOB)])
        self.assertEqual(REQUIRED[-1], RESULT_JOB)
        browsers = REQUIRED[5:-1]
        for engine, parts in (('chromium', 4), ('firefox', 6), ('webkit', 6)):
            self.assertEqual([name for name in browsers if '(%s,' % engine in name],
                             [called('Browser tests (%s, %d of %d)' % (engine, part, parts))
                              for part in range(1, parts + 1)])
        self.assertEqual(len(browsers), 16)

    def test_a_job_that_is_not_known_or_a_failed_documents_job_builds(self):
        self.assertEqual(self.reason(jobs={(RUN_ID, 1): passed_jobs() + [job('Checks / New job')]}), 'unexpected_job')
        for change in ({'conclusion': 'failure'}, {'status': 'in_progress', 'conclusion': None}):
            self.assertEqual(self.reason(jobs={(RUN_ID, 1): passed_jobs(**{DOCUMENTS_JOB: change})}),
                             'optional_job_did_not_pass')

    def test_an_attempt_needs_exactly_one_package_of_its_own(self):
        before_the_attempt = package(created='2026-12-18T02:59:59Z')
        for artifacts in ([], [gallery()], [before_the_attempt], [package(), package(id=9500)],
                          [package(), package(tree=OTHER_TREE, id=9501)],
                          [package(name='igames-release-latest.tar.gz')], [package(name=package_name(TREE, 1) + '.sig')]):
            with self.subTest(artifacts=[artifact['name'] for artifact in artifacts]):
                self.assertEqual(self.reason(artifacts={RUN_ID: artifacts}), 'no_single_package_in_this_attempt')

    def test_an_expired_package_or_one_without_a_recorded_digest_or_with_a_wrong_size_builds(self):
        for change in ({'expired': True}, {'expired': None}, {'digest': None}, {'digest': 'sha256:' + 'F' * 64},
                       {'digest': 'sha1:' + 'f' * 40}, {'digest': 'sha256:' + 'f' * 63}, {'size_in_bytes': 0},
                       {'size_in_bytes': 256 * 1024 * 1024 + 1}, {'size_in_bytes': None}, {'id': '9001'}):
            with self.subTest(change=change):
                self.assertEqual(self.reason(artifacts={RUN_ID: [package(**change)]}), 'package_not_usable')

    def test_a_package_that_another_run_made_builds(self):
        for source in ({'id': RUN_ID + 5, 'head_sha': HEAD}, {'id': RUN_ID, 'head_sha': '8' * 40}, None):
            self.assertEqual(self.reason(artifacts={RUN_ID: [package(workflow_run=source)]}), 'package_of_another_run')

    def test_a_package_that_was_not_made_while_the_package_job_ran_builds(self):
        for created in ('2026-12-18T03:00:05Z', '2026-12-18T03:01:55Z'):
            self.assertEqual(self.reason(artifacts={RUN_ID: [package(created=created)]}),
                             'package_not_from_the_package_job')

    def test_each_consumer_must_record_that_it_tested_this_package(self):
        records = {
            'no record': [],
            'another artifact': [notice(ARTIFACT_ID + 7)],
            'another digest': [notice(digest='0' * 64)],
            'two records': [notice(), notice(ARTIFACT_ID + 7)],
            'another title': [dict(notice(), title='Tested gallery build')],
        }
        for name in CONSUMERS:
            for case, annotations in records.items():
                with self.subTest(name=name, case=case):
                    self.assertEqual(self.reason(annotations={job_id(name): annotations}),
                                     'a_check_did_not_test_this_package')

    def test_the_consumers_are_the_container_test_and_each_browser_part(self):
        self.assertEqual(CONSUMERS, REQUIRED[4:-1])
        self.assertEqual(len(CONSUMERS), 17)

    def test_an_error_of_the_api_is_not_hidden(self):
        class Offline(Evidence):
            def check_runs_of_head(self, head_sha):
                raise urllib.error.URLError('offline')

        with self.assertRaises(urllib.error.URLError):
            decide(push(), Offline())


class Superseded(unittest.TestCase):
    """A revision that main has left behind gets no checks and no deployment: the newer revision has its own run."""

    def test_a_revision_that_main_left_behind_reads_no_evidence(self):
        evidence = Evidence()
        evidence.main_revisions = [OLDER_MAIN]
        decision = select(push(), evidence)
        self.assertEqual((decision.mode, decision.reason, decision.artifact_id), ('superseded', 'main_moved', None))
        self.assertEqual((evidence.read_pulls, evidence.read_annotations), (0, []))

    def test_a_package_is_not_promoted_when_main_moved_while_the_evidence_was_read(self):
        evidence = Evidence()
        evidence.main_revisions = [MERGE_COMMIT_ON_MAIN, OLDER_MAIN]
        decision = select(push(), evidence)
        self.assertEqual((decision.mode, decision.reason), ('superseded', 'main_moved'))
        self.assertEqual((decision.artifact_id, decision.digest, decision.run_id), (None, None, None))
        self.assertEqual(evidence.read_pulls, 1)

    def test_a_fresh_build_is_not_started_for_a_revision_that_main_left_behind(self):
        evidence = Evidence()
        evidence.main_revisions = [MERGE_COMMIT_ON_MAIN, OLDER_MAIN]
        self.assertEqual(select(push(changed_paths=('yarn.lock',)), evidence).mode, 'superseded')

    def test_a_manual_run_on_the_newest_revision_builds(self):
        self.assertEqual(select(push(event_name='workflow_dispatch'), Evidence()),
                         select_release.build('not_a_push_to_main'))

    def test_an_error_of_the_read_of_main_is_not_hidden(self):
        class Offline(Evidence):
            def main_revision(self):
                raise urllib.error.URLError('offline')

        with self.assertRaises(urllib.error.URLError):
            select(push(), Offline())


class GitHubLists(unittest.TestCase):
    """A list that does not fit in one page is a doubt, not a part of the evidence."""

    def api(self, answer):
        api = select_release.GitHub(REPOSITORY, 'token')
        api.get = lambda path, **query: answer
        return api

    def test_a_whole_list_is_returned(self):
        self.assertEqual(self.api({'total_count': 2, 'jobs': [1, 2]}).jobs_of_attempt(RUN_ID, 1), [1, 2])
        self.assertEqual(self.api([{'title': 'x'}]).annotations_of_job(7), [{'title': 'x'}])

    def test_the_revision_of_main_is_read_from_the_branch_reference(self):
        api = self.api({'ref': 'refs/heads/main', 'object': {'type': 'commit', 'sha': MERGE_COMMIT_ON_MAIN}})
        self.assertEqual(api.main_revision(), MERGE_COMMIT_ON_MAIN)

    def test_a_list_with_more_entries_than_the_page_is_refused(self):
        with self.assertRaises(ValueError):
            self.api({'total_count': 3, 'artifacts': [1, 2]}).artifacts_of_run(RUN_ID)
        with self.assertRaises(ValueError):
            self.api([0] * 100).annotations_of_job(7)


class WorkflowOutputs(unittest.TestCase):
    """The whole script on a real Git history: the facts that it reads and the outputs that it writes."""

    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.git('init', '--quiet', '--initial-branch=main')
        self.commit('README.md', 'first')
        self.before = self.git('rev-parse', 'HEAD').strip()

    def git(self, *arguments):
        identity = ('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false')
        return subprocess.run(('git', '-C', str(self.root)) + identity + arguments, check=True,
                              capture_output=True, text=True).stdout

    def commit(self, path, text):
        target = self.root / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(text)
        self.git('add', path)
        self.git('commit', '--quiet', '-m', 'change ' + path)

    def run_script(self, evidence_for, event_name='push', main_revision=None):
        sha = self.git('rev-parse', 'HEAD').strip()
        tree = self.git('rev-parse', 'HEAD^{tree}').strip()
        event = self.root / 'event.json'
        event.write_text(json.dumps({'before': self.before}))
        output = self.root / 'output.txt'
        environment = {
            'GITHUB_REPOSITORY': REPOSITORY, 'GITHUB_EVENT_NAME': event_name, 'GITHUB_REF': 'refs/heads/main',
            'GITHUB_SHA': sha, 'GITHUB_EVENT_PATH': str(event), 'GITHUB_OUTPUT': str(output), 'GH_TOKEN': 'unused',
        }
        api = evidence_for(sha, tree, self.before)
        api.main_revision = main_revision or (lambda: sha)
        current = os.getcwd()
        os.chdir(self.root)
        try:
            with mock.patch.dict(os.environ, environment, clear=True), \
                    mock.patch.object(select_release, 'GitHub', lambda *arguments: api):
                select_release.main()
        finally:
            os.chdir(current)
        return dict(line.split('=', 1) for line in output.read_text().splitlines())

    @staticmethod
    def evidence(sha, tree, before):
        class Api(Evidence):
            def pulls_of_commit(self, commit):
                return [pull_request(merge_commit_sha=sha)] if commit == sha else []
        commit = tested_commit(tree={'sha': tree}, parents=[{'sha': before}, {'sha': HEAD}])
        return Api(commits={TESTED_MERGE: commit}, artifacts={RUN_ID: [package(tree=tree), gallery()]})

    def test_a_merge_of_code_writes_the_package_to_promote(self):
        self.commit('src/app/page.tsx', 'page')
        outputs = self.run_script(self.evidence)
        self.assertEqual(outputs, {
            'mode': 'promote', 'reason': 'verified_package', 'pull-request': str(NUMBER), 'run-id': str(RUN_ID),
            'run-attempt': '1', 'merge-commit': TESTED_MERGE, 'artifact-id': str(ARTIFACT_ID),
            'artifact-name': package_name(self.git('rev-parse', 'HEAD^{tree}').strip(), 1), 'digest': DIGEST,
        })

    def test_a_merge_that_changes_a_workflow_writes_a_fresh_build(self):
        self.commit('.github/workflows/verify.yml', 'name: changed')
        outputs = self.run_script(self.evidence)
        self.assertEqual((outputs['mode'], outputs['reason'], outputs['artifact-id']), ('build', 'pipeline_changed', ''))

    def test_two_commits_in_one_push_write_a_fresh_build(self):
        self.commit('src/app/page.tsx', 'page')
        self.commit('src/app/layout.tsx', 'layout')
        self.assertEqual(self.run_script(self.evidence)['reason'], 'not_one_merge_commit')

    def test_a_manual_run_writes_a_fresh_build(self):
        self.commit('src/app/page.tsx', 'page')
        self.assertEqual(self.run_script(self.evidence, event_name='workflow_dispatch')['reason'], 'not_a_push_to_main')

    def test_a_revision_that_main_left_behind_writes_no_package_and_no_build(self):
        self.commit('src/app/page.tsx', 'page')
        outputs = self.run_script(self.evidence, main_revision=lambda: OLDER_MAIN)
        self.assertEqual((outputs['mode'], outputs['reason']), ('superseded', 'main_moved'))
        self.assertEqual({outputs[name] for name in ('pull-request', 'run-id', 'artifact-id', 'digest')}, {''})

    def test_a_read_of_main_that_fails_writes_a_fresh_build(self):
        self.commit('src/app/page.tsx', 'page')

        def offline():
            raise urllib.error.URLError('offline')

        outputs = self.run_script(self.evidence, main_revision=offline)
        self.assertEqual((outputs['mode'], outputs['reason'], outputs['artifact-id']),
                         ('build', 'evidence_not_readable', ''))

    def test_a_run_on_the_main_before_the_earlier_merge_writes_a_fresh_build(self):
        self.commit('src/app/page.tsx', 'page')

        def stale(sha, tree, before):
            evidence = self.evidence(sha, tree, before)
            evidence.commits[TESTED_MERGE]['parents'][0]['sha'] = OLDER_MAIN
            return evidence

        outputs = self.run_script(stale)
        self.assertEqual((outputs['mode'], outputs['reason'], outputs['digest']), ('build', 'stale_base', ''))

    def test_an_api_that_does_not_answer_or_a_fault_of_the_script_writes_a_fresh_build(self):
        self.commit('src/app/page.tsx', 'page')
        for error in (urllib.error.URLError('offline'), KeyError('run_started_at'), TypeError('unexpected answer')):
            def broken(sha, tree, before, error=error):
                class Api(Evidence):
                    def pulls_of_commit(self, commit):
                        raise error
                return Api()

            outputs = self.run_script(broken)
            self.assertEqual((outputs['mode'], outputs['reason']), ('build', 'evidence_not_readable'))


if __name__ == '__main__':
    unittest.main()
