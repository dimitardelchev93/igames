"""Wait for the build results of this run, then give their artifact IDs and digests.

A browser job starts at the same time as the build jobs and prepares its
browser while they build. This step ends when each named result is there, so
the job tests the bytes that the build jobs made and builds nothing itself.
It stops early when a build job did not pass.
"""
import os
import sys
import time
import urllib.error

from release_candidate import DIGEST, GALLERY_JOB, PACKAGE_JOB
from select_release import GitHub

PRODUCERS = {'package': PACKAGE_JOB, 'gallery': GALLERY_JOB}
TIMEOUT_SECONDS = 300
INTERVAL_SECONDS = 3


class NoResult(Exception):
    pass


def find(artifacts, name):
    """The one artifact with this name, with the digest that GitHub recorded, or None."""
    matches = [artifact for artifact in artifacts if artifact.get('name') == name]
    if len(matches) != 1:
        return None
    artifact = matches[0]
    digest = DIGEST.fullmatch(artifact.get('digest') or '')
    if artifact.get('expired') is not False or not digest or not isinstance(artifact.get('id'), int):
        return None
    return artifact['id'], digest.group(1)


def failed_producers(jobs, keys):
    """The build jobs of this attempt that ended without success. A job of a called workflow has a prefix."""
    names = {PRODUCERS[key] for key in keys}
    return sorted({job['name'].rsplit(' / ', 1)[-1] for job in jobs
                   if (job.get('name') or '').rsplit(' / ', 1)[-1] in names
                   and job.get('status') == 'completed' and job.get('conclusion') != 'success'})


def wait(wanted, read_artifacts, read_jobs, clock=time.monotonic, sleep=time.sleep):
    """`wanted` maps a key of PRODUCERS to an artifact name. The answer maps each key to its ID and digest."""
    deadline = clock() + TIMEOUT_SECONDS
    found = {}
    while True:
        try:
            artifacts = read_artifacts()
            for key, name in wanted.items():
                if key not in found:
                    result = find(artifacts, name)
                    if result:
                        found[key] = result
            if len(found) == len(wanted):
                return found
            failed = failed_producers(read_jobs(), [key for key in wanted if key not in found])
        except (OSError, ValueError, urllib.error.URLError):
            # No answer or a limit of the API: the next read can pass.
            failed = []
        if failed:
            raise NoResult('These build jobs did not pass: %s' % ', '.join(failed))
        if clock() >= deadline:
            missing = ', '.join(wanted[key] for key in wanted if key not in found)
            raise NoResult('No build result after %d seconds: %s' % (TIMEOUT_SECONDS, missing))
        sleep(INTERVAL_SECONDS)


def main():
    wanted = dict(argument.split('=', 1) for argument in sys.argv[1:])
    if not wanted or any(key not in PRODUCERS or not name for key, name in wanted.items()):
        raise SystemExit('Pass %s' % ' and '.join('%s=<artifact name>' % key for key in PRODUCERS))
    environment = os.environ
    api = GitHub(environment['GITHUB_REPOSITORY'], environment['GH_TOKEN'],
                 environment.get('GITHUB_API_URL', 'https://api.github.com'))
    run_id = int(environment['GITHUB_RUN_ID'])
    attempt = int(environment.get('GITHUB_RUN_ATTEMPT') or '1')
    try:
        found = wait(wanted, lambda: api.artifacts_of_run(run_id), lambda: api.jobs_of_attempt(run_id, attempt))
    except NoResult as error:
        raise SystemExit(str(error))
    with open(environment.get('GITHUB_OUTPUT') or os.devnull, 'a', encoding='utf-8') as target:
        target.write('ids=%s\n' % ','.join(str(found[key][0]) for key in wanted))
        for key in wanted:
            target.write('%s-id=%d\n%s-digest=%s\n' % (key, found[key][0], key, found[key][1]))
    for key, name in wanted.items():
        print('%s: artifact %d, sha256 %s' % (name, found[key][0], found[key][1]))


if __name__ == '__main__':
    main()
