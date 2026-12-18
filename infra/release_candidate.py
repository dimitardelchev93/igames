"""One definition of a release candidate: the names of the build results, the browser jobs and the job names.

The plan of a run (plan_checks.py), the wait of a job for the build results
(wait_for_artifacts.py), the release decision (select_release.py) and the
workflows use these values. test_release_candidate.py compares them with the
workflow files, so a change of one side without the other fails a test.
"""
import re

VERIFY_WORKFLOW = '.github/workflows/verify.yml'
CHECKS_WORKFLOW = '.github/workflows/checks.yml'

SCOPES = ('critical', 'full')
ENGINES = ('chromium', 'firefox', 'webkit')
# A pull request check runs the critical set in Chromium only. The full set runs each engine.
BROWSER_PARTS = {
    'critical': {'chromium': 8},
    'full': {'chromium': 4, 'firefox': 7, 'webkit': 8},
}
# A runner has two processors. Chromium runs two tests at a time; the other engines run one.
BROWSER_WORKERS = {'chromium': 2, 'firefox': 1, 'webkit': 1}

PLAN_JOB = 'Select the checks'
DOCUMENTS_JOB = 'Documents'
RESULT_JOB = 'Pull request check'
CHECKS_CALLER = 'Checks'
PACKAGE_JOB = 'Release package'
GALLERY_JOB = 'Gallery build'
QUALITY_JOB = 'Quality checks'
CONTAINER_JOB = 'Container smoke test'
BROWSER_JOB = 'Browser tests (%s, %d of %d)'
OPTIONAL_JOBS = (DOCUMENTS_JOB,)

REVISION = re.compile(r'[0-9a-f]{40}')
DIGEST = re.compile(r'sha256:([0-9a-f]{64})')
PACKAGE_NAME = re.compile(r'igames-release-([0-9a-f]{40})-attempt-([1-9][0-9]{0,3})\.tar\.gz')
TESTED_NOTICE_TITLE = 'Tested release package'


def package_name(tree, attempt):
    """The name of the release package: the Git tree that was built and the attempt of the run."""
    return 'igames-release-%s-attempt-%d.tar.gz' % (tree, attempt)


def gallery_name(tree, attempt):
    """The gallery build of one tree. It serves the gallery tests only and never goes to production."""
    return 'igames-gallery-%s-attempt-%d.tar.gz' % (tree, attempt)


def browser_jobs(scope):
    """One job for each part of each engine of the scope. The parts run at the same time."""
    return [{'engine': engine, 'part': part, 'of': BROWSER_PARTS[scope][engine], 'workers': BROWSER_WORKERS[engine]}
            for engine in ENGINES if engine in BROWSER_PARTS[scope]
            for part in range(1, BROWSER_PARTS[scope][engine] + 1)]


def called(name):
    """The name that GitHub gives a job of checks.yml: the name of the calling job comes first."""
    return '%s / %s' % (CHECKS_CALLER, name)


def package_consumers(scope):
    """The jobs that test the release package: the container test and each browser job."""
    return [called(CONTAINER_JOB)] + [called(BROWSER_JOB % (job['engine'], job['part'], job['of']))
                                      for job in browser_jobs(scope)]


def required_jobs(scope):
    """Each job that a pull request check with code must run, with its exact name."""
    return ([PLAN_JOB, called(PACKAGE_JOB), called(GALLERY_JOB), called(QUALITY_JOB)]
            + package_consumers(scope) + [RESULT_JOB])


def tested_notice(artifact_id, digest):
    """The text that a job records after it checked the SHA-256 of the package that it then tests."""
    return 'artifact %d sha256 %s' % (artifact_id, digest)
