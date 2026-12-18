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
DEPLOY_WORKFLOW = '.github/workflows/deploy.yml'
BROWSER_JOB_IN_WORKFLOW = 'Browser tests (${{ matrix.engine }}, ${{ matrix.part }} of ${{ matrix.of }})'


def job_names(workflow):
    """The `name:` of each job: a name line with four spaces, right below a job key with two spaces."""
    text = (ROOT / workflow).read_text()
    return re.findall(r'^  [a-z-]+:\n    name: (.+)$', text, flags=re.MULTILINE)


def jobs_of(workflow):
    """The text of each job of a workflow file, by its key."""
    body = (ROOT / workflow).read_text().split('\njobs:\n', 1)[1]
    parts = re.split(r'^  ([a-z-]+):\n', body, flags=re.MULTILINE)
    return dict(zip(parts[1::2], parts[2::2]))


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
        text = (ROOT / DEPLOY_WORKFLOW).read_text()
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

    def test_the_browser_job_uses_each_value_of_a_planned_job(self):
        text = (ROOT / CHECKS_WORKFLOW).read_text()
        for job in browser_jobs('full'):
            for key in job:
                self.assertIn('${{ matrix.%s }}' % key, text)
        self.assertIn('      WORKERS: ${{ matrix.workers }}\n', text)
        self.assertIn('yarn test:e2e --test-list "$RUNNER_TEMP/tests.txt" --workers "$WORKERS"\n', text)
        self.assertNotIn('engine: [', text)


class Caches(unittest.TestCase):
    """A run of a pull request can save a cache that a later run restores, so no job restores one."""

    FILES = ('.github/actions/setup/action.yml', CHECKS_WORKFLOW, VERIFY_WORKFLOW, DEPLOY_WORKFLOW)

    def test_no_step_uses_a_cache_action(self):
        for name in self.FILES:
            self.assertNotIn('actions/cache', (ROOT / name).read_text(), name)

    def test_the_setup_installs_the_locked_packages_each_time_and_node_restores_no_package_cache(self):
        setup = (ROOT / '.github/actions/setup/action.yml').read_text()
        self.assertIn('        package-manager-cache: false\n', setup)
        self.assertIn('    - name: Install locked dependencies\n      shell: bash\n'
                      '      run: yarn install --frozen-lockfile --non-interactive\n', setup)
        self.assertNotRegex(setup, r'\n\s+(if|cache): ')
        self.assertNotIn('inputs', setup)


class ReleaseWorkflow(unittest.TestCase):
    """The points of the release workflow that keep an older revision and a planted file away from a release."""

    def setUp(self):
        self.jobs = jobs_of(DEPLOY_WORKFLOW)

    def test_the_decision_is_in_no_concurrency_group_so_an_older_run_cannot_cancel_it(self):
        self.assertNotIn('concurrency:', self.jobs['select'])

    def test_the_checks_and_the_job_of_a_promotion_cancel_the_checks_of_an_older_revision(self):
        group = '    concurrency:\n      group: igames-release-verify\n      cancel-in-progress: true\n'
        self.assertIn(group, self.jobs['checks'])
        self.assertIn(group, self.jobs['supersede'])
        self.assertIn("    if: needs.select.outputs.mode == 'build'\n", self.jobs['checks'])
        self.assertIn("    if: needs.select.outputs.mode == 'promote'\n", self.jobs['supersede'])

    def test_deployments_run_one_at_a_time_and_only_for_a_promotion_or_a_fresh_build_that_passed(self):
        deploy = self.jobs['deploy']
        self.assertIn('    concurrency:\n      group: igames-production\n      cancel-in-progress: false\n', deploy)
        self.assertIn("(needs.select.outputs.mode == 'promote' && needs.checks.result == 'skipped')", deploy)
        self.assertIn("(needs.select.outputs.mode == 'build' && needs.checks.result == 'success')", deploy)
        self.assertNotIn('superseded', deploy)

    def test_only_the_deployment_step_reads_a_secret(self):
        text = (ROOT / DEPLOY_WORKFLOW).read_text()
        self.assertEqual(text.count('secrets.'), 2)
        step = self.jobs['deploy'].split('      - name: Deploy verified standalone package\n')[1].split('      - name: ')[0]
        self.assertEqual(step.count('secrets.'), 2)

    def test_a_downloaded_file_is_known_by_its_digest_and_never_by_its_name(self):
        for name in (CHECKS_WORKFLOW, DEPLOY_WORKFLOW):
            text = (ROOT / name).read_text()
            self.assertNotIn('-name "$', text, name)
            self.assertNotIn('basename', text, name)
            for block in text.split('sha256sum --check --strict')[:-1]:
                self.assertIn('test "${#files[@]}" = 1', block.split('\n        run: |\n')[-1], name)

    def test_python_of_a_step_that_follows_a_checkout_does_not_import_from_the_working_folder(self):
        self.assertIn("python3 -I - ", (ROOT / 'infra/verify-site.sh').read_text())
        self.assertIn("python3 -I -B -c 'import sys; from pathlib import Path; sys.path.insert(0, \"infra\")",
                      (ROOT / CHECKS_WORKFLOW).read_text())


class Definition(unittest.TestCase):
    def test_each_engine_of_a_scope_has_each_of_its_parts_one_time(self):
        for scope in SCOPES:
            jobs = browser_jobs(scope)
            for engine in ENGINES:
                parts = [job for job in jobs if job['engine'] == engine]
                total = BROWSER_PARTS[scope].get(engine, 0)
                self.assertEqual([job['part'] for job in parts], list(range(1, total + 1)))
                self.assertEqual({job['of'] for job in parts}, {total} if total else set())
            self.assertEqual(len(jobs), sum(BROWSER_PARTS[scope].values()))

    def test_a_pull_request_check_needs_chromium_only_and_the_full_set_needs_each_engine(self):
        self.assertEqual(set(BROWSER_PARTS['critical']), {'chromium'})
        self.assertEqual(set(BROWSER_PARTS['full']), set(ENGINES))
        self.assertEqual([name for name in required_jobs('critical') if 'firefox' in name or 'webkit' in name], [])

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
