"""The shared definition against the workflow files: the job names, the browser parts and the record of a test."""
from pathlib import Path
import re
import unittest

import release_candidate
from release_candidate import (BROWSER_JOB, BROWSER_PARTS, CHECKS_CALLER, CHECKS_WORKFLOW, CONTAINER_JOB,
                               DOCUMENTS_JOB, ENGINES, GALLERY_JOB, PACKAGE_JOB, PACKAGE_NAME, PLAN_JOB, QUALITY_JOB,
                               RESULT_JOB, SCOPES, TESTED_NOTICE_TITLE, VERIFY_WORKFLOW, browser_jobs, called,
                               gallery_name, package_consumers, package_name, required_jobs, tested_notice)

ROOT = Path(__file__).resolve().parent.parent
BROWSER_JOB_IN_WORKFLOW = 'Browser tests (${{ matrix.engine }}, ${{ matrix.part }} of ${{ matrix.of }})'


def job_names(workflow):
    """The `name:` of each job: a name line with four spaces, right below a job key with two spaces."""
    text = (ROOT / workflow).read_text()
    return re.findall(r'^  [a-z-]+:\n    name: (.+)$', text, flags=re.MULTILINE)


class Workflows(unittest.TestCase):
    def test_the_jobs_of_the_checks_workflow_are_the_named_ones(self):
        self.assertEqual(sorted(job_names(CHECKS_WORKFLOW)),
                         sorted([PACKAGE_JOB, CONTAINER_JOB, GALLERY_JOB, QUALITY_JOB, BROWSER_JOB_IN_WORKFLOW]))

    def test_the_browser_job_name_of_the_workflow_gives_the_name_that_the_decision_expects(self):
        for scope in SCOPES:
            for job in browser_jobs(scope):
                in_workflow = (BROWSER_JOB_IN_WORKFLOW.replace('${{ matrix.engine }}', job['engine'])
                               .replace('${{ matrix.part }}', str(job['part'])).replace('${{ matrix.of }}', str(job['of'])))
                self.assertEqual(in_workflow, BROWSER_JOB % (job['engine'], job['part'], job['of']))

    def test_the_jobs_of_the_pull_request_workflow_are_the_named_ones(self):
        self.assertEqual(job_names(VERIFY_WORKFLOW), [PLAN_JOB, DOCUMENTS_JOB, CHECKS_CALLER, RESULT_JOB])
        self.assertIn('    uses: ./%s\n' % CHECKS_WORKFLOW, (ROOT / VERIFY_WORKFLOW).read_text())

    def test_the_release_workflow_calls_the_same_checks(self):
        text = (ROOT / '.github/workflows/deploy.yml').read_text()
        self.assertIn('    uses: ./%s\n' % CHECKS_WORKFLOW, text)
        self.assertIn('    name: %s\n' % CHECKS_CALLER, text)

    def test_each_job_that_tests_the_package_records_it_after_the_digest_check(self):
        text = (ROOT / CHECKS_WORKFLOW).read_text()
        record = 'echo "::notice title=%s::%s"' % (
            TESTED_NOTICE_TITLE, 'artifact $PACKAGE_ID sha256 $PACKAGE_DIGEST')
        self.assertEqual(text.count(record), 2)
        for block in text.split(record)[:2]:
            self.assertIn('sha256sum --check --strict', block.rsplit('run: |', 1)[1])
        self.assertEqual(tested_notice(12, 'ab'), 'artifact 12 sha256 ab')

    def test_a_job_that_tests_the_package_builds_no_application(self):
        jobs = (ROOT / CHECKS_WORKFLOW).read_text().split('\n  container:\n')[1].split('\n  gallery:\n')
        container, browsers = jobs[0], jobs[1].split('\n  browser-tests:\n')[1]
        for job in (container, browsers):
            self.assertNotIn('yarn build', job)
        self.assertNotIn('./.github/actions/setup', container)
        self.assertIn("E2E_SITE_BUNDLE: ${{ runner.temp }}/site/bundle", browsers)
        self.assertTrue(browsers.endswith('        run: test ! -e .next\n'))

    def test_the_browser_matrix_comes_from_the_plan_and_no_list_is_in_the_workflow(self):
        text = (ROOT / CHECKS_WORKFLOW).read_text()
        self.assertIn('include: ${{ fromJSON(inputs.browser-jobs) }}', text)
        self.assertNotIn('engine: [', text)


class Definition(unittest.TestCase):
    def test_each_engine_has_each_of_its_parts_one_time(self):
        for scope in SCOPES:
            jobs = browser_jobs(scope)
            for engine in ENGINES:
                parts = [job for job in jobs if job['engine'] == engine]
                self.assertEqual([job['part'] for job in parts], list(range(1, BROWSER_PARTS[scope][engine] + 1)))
                self.assertEqual({job['of'] for job in parts}, {BROWSER_PARTS[scope][engine]})
            self.assertEqual(len(jobs), sum(BROWSER_PARTS[scope].values()))

    def test_the_required_jobs_hold_each_name_one_time(self):
        for scope in SCOPES:
            required = required_jobs(scope)
            self.assertEqual(len(required), len(set(required)))
            self.assertEqual(len(required), 6 + sum(BROWSER_PARTS[scope].values()))
            self.assertTrue(set(package_consumers(scope)) < set(required))
            self.assertNotIn(DOCUMENTS_JOB, required)

    def test_a_job_of_the_checks_workflow_has_the_name_of_the_caller_first(self):
        self.assertEqual(called(PACKAGE_JOB), 'Checks / Release package')

    def test_only_the_release_package_has_a_release_name(self):
        tree = 'd' * 40
        self.assertEqual(PACKAGE_NAME.fullmatch(package_name(tree, 3)).groups(), (tree, '3'))
        self.assertIsNone(PACKAGE_NAME.fullmatch(gallery_name(tree, 3)))
        self.assertIsNone(PACKAGE_NAME.fullmatch(package_name(tree, 3) + '.sig'))
        self.assertEqual(release_candidate.OPTIONAL_JOBS, (DOCUMENTS_JOB,))


if __name__ == '__main__':
    unittest.main()
