"""The plan of the checks on real Git histories: documents only or not, the names and the browser jobs."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from plan_checks import is_document, plan, select_checks
import release_candidate
from release_candidate import PACKAGE_NAME, browser_jobs, gallery_name

SCRIPT = Path(__file__).with_name('plan_checks.py')


class Repository:
    """One commit on main, and the branch `change` checked out: documents, a source file and other Markdown."""

    def __init__(self, test):
        folder = tempfile.TemporaryDirectory()
        test.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.git('init', '--quiet', '--initial-branch=main')
        for path, text in (('README.md', '# Project\n'), ('docs/guide.md', '# Guide\n'), ('docs/notes.md', '# Notes\n'),
                           ('infra/README.md', '# Infrastructure\n'), ('src/page.ts', 'export const page = 1\n')):
            self.write(path, text)
        self.commit('base')
        self.git('switch', '--quiet', '--create', 'change')

    def git(self, *arguments):
        identity = ('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false')
        environment = dict(os.environ, GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM='1')
        return subprocess.run(('git', '-C', str(self.root)) + identity + arguments, check=True, capture_output=True,
                              text=True, env=environment).stdout.strip()

    def write(self, path, text):
        target = self.root / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(text)

    def commit(self, message):
        self.git('add', '--all')
        self.git('commit', '--quiet', '--allow-empty', '--message=' + message)

    def select(self, base=None, head=None):
        current = os.getcwd()
        os.chdir(self.root)
        try:
            return select_checks(self.git('rev-parse', 'main') if base is None else base,
                                 self.git('rev-parse', 'HEAD') if head is None else head)[0]
        finally:
            os.chdir(current)


class DocumentsOnly(unittest.TestCase):
    def selection_after(self, change):
        repository = Repository(self)
        change(repository)
        repository.commit('change')
        return repository.select()

    def test_documents_skip_the_build_and_the_browser_tests(self):
        def readme_and_guide(repository):
            repository.write('README.md', '# Project\n\nMore.\n')
            repository.write('docs/guide.md', '# Guide\n\nMore.\n')

        def new_and_deleted_document(repository):
            repository.write('docs/topics/new.md', '# New\n')
            repository.git('rm', '--quiet', 'docs/notes.md')

        cases = {
            'a change of README.md and of a file under docs/': readme_and_guide,
            'a new document in a folder under docs/ and a deleted document': new_and_deleted_document,
            'a rename inside docs/': lambda repository: repository.git('mv', 'docs/guide.md', 'docs/manual.md'),
        }
        for name, change in cases.items():
            with self.subTest(name):
                self.assertTrue(self.selection_after(change))

    def test_each_other_change_runs_the_normal_checks(self):
        def document_and_source(repository):
            repository.write('docs/guide.md', '# Guide\n\nMore.\n')
            repository.write('src/page.ts', 'export const page = 2\n')

        cases = {
            'a document and a source file': document_and_source,
            'a source file only': lambda repository: repository.write('src/page.ts', 'export const page = 2\n'),
            'a document that moves out of docs/': lambda repository: repository.git('mv', 'docs/guide.md', 'src/guide.md'),
            'a Markdown file that moves into docs/': lambda repository: repository.git('mv', 'infra/README.md',
                                                                                     'docs/infra.md'),
            'a Markdown file outside docs/': lambda repository: repository.write('infra/README.md', '# Changed\n'),
            'a file under docs/ that is not Markdown': lambda repository: repository.write('docs/picture.svg', '<svg />\n'),
            'a branch with no change': lambda repository: None,
        }
        for name, change in cases.items():
            with self.subTest(name):
                self.assertFalse(self.selection_after(change))

    def test_only_the_changes_of_the_branch_count_when_main_has_moved_on(self):
        repository = Repository(self)
        repository.write('docs/guide.md', '# Guide\n\nMore.\n')
        repository.commit('documents')
        repository.git('switch', '--quiet', 'main')
        repository.write('src/page.ts', 'export const page = 2\n')
        repository.commit('code on main')
        self.assertTrue(repository.select(head=repository.git('rev-parse', 'change')))

    def test_missing_or_unknown_revisions_run_the_normal_checks(self):
        repository = Repository(self)
        self.assertFalse(repository.select(base='', head=''))
        self.assertFalse(repository.select(base='no-such-revision', head='HEAD'))

    def test_a_document_is_the_readme_or_markdown_under_docs(self):
        self.assertTrue(is_document('README.md') and is_document('docs/a/b.md'))
        for path in ('docs/a.mdx', 'infra/README.md', 'src/docs/a.md', 'readme.md', 'docs.md'):
            self.assertFalse(is_document(path), path)


class Names(unittest.TestCase):
    TREE = 'd' * 40

    def test_the_package_name_is_the_one_that_the_release_decision_reads(self):
        outputs, _ = plan('critical', '', '', 3, self.TREE)
        match = PACKAGE_NAME.fullmatch(outputs['package'])
        self.assertEqual((match.group(1), match.group(2)), (self.TREE, '3'))

    def test_the_gallery_has_its_own_name_and_is_never_a_release_package(self):
        self.assertEqual(gallery_name(self.TREE, 2), 'igames-gallery-%s-attempt-2.tar.gz' % self.TREE)
        self.assertIsNone(PACKAGE_NAME.fullmatch(gallery_name(self.TREE, 2)))

    def test_a_new_attempt_gives_new_names(self):
        first, _ = plan('full', '', '', 1, self.TREE)
        second, _ = plan('full', '', '', 2, self.TREE)
        self.assertNotEqual(first['package'], second['package'])
        self.assertNotEqual(first['gallery'], second['gallery'])


class BrowserJobs(unittest.TestCase):
    def test_each_engine_of_a_scope_has_each_of_its_parts_one_time(self):
        for scope in release_candidate.SCOPES:
            jobs = browser_jobs(scope)
            for engine in release_candidate.ENGINES:
                parts = [job for job in jobs if job['engine'] == engine]
                total = release_candidate.BROWSER_PARTS[scope].get(engine, 0)
                self.assertEqual([job['part'] for job in parts], list(range(1, total + 1)))
                self.assertEqual({job['of'] for job in parts}, {total} if total else set())
                self.assertEqual({job['workers'] for job in parts},
                                 {release_candidate.BROWSER_WORKERS[engine]} if total else set())
            self.assertEqual(len(jobs), sum(release_candidate.BROWSER_PARTS[scope].values()))

    def test_a_pull_request_runs_chromium_only_and_the_full_set_runs_each_engine(self):
        self.assertEqual({job['engine'] for job in browser_jobs('critical')}, {'chromium'})
        self.assertEqual({job['engine'] for job in browser_jobs('full')}, set(release_candidate.ENGINES))
        self.assertEqual(browser_jobs('critical')[0], {'engine': 'chromium', 'part': 1, 'of': 8, 'workers': 2})

    def test_the_plan_gives_the_jobs_as_one_line_of_json(self):
        outputs, _ = plan('critical', '', '', 1, 'd' * 40)
        self.assertNotIn('\n', outputs['browser-jobs'])
        self.assertEqual(json.loads(outputs['browser-jobs']), browser_jobs('critical'))


class Script(unittest.TestCase):
    """The whole script, as the workflow runs it."""

    def run_script(self, repository, *arguments, attempt='1'):
        output = repository.root / 'output.txt'
        environment = dict(os.environ, GITHUB_OUTPUT=str(output), GITHUB_RUN_ATTEMPT=attempt,
                           GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM='1')
        subprocess.run((sys.executable, '-B', str(SCRIPT)) + arguments, check=True, capture_output=True, text=True,
                       cwd=repository.root, env=environment)
        return dict(line.split('=', 1) for line in output.read_text().splitlines())

    def test_a_pull_request_with_code_gets_the_critical_set_and_names_for_its_tree(self):
        repository = Repository(self)
        repository.write('src/page.ts', 'export const page = 2\n')
        repository.commit('change')
        tree = repository.git('rev-parse', 'HEAD^{tree}')
        outputs = self.run_script(repository, '--scope', 'critical', '--base', repository.git('rev-parse', 'main'),
                                  '--head', repository.git('rev-parse', 'HEAD'), attempt='2')
        self.assertEqual(outputs['documents-only'], 'false')
        self.assertEqual(outputs['scope'], 'critical')
        self.assertEqual(outputs['tree'], tree)
        self.assertEqual(outputs['package'], 'igames-release-%s-attempt-2.tar.gz' % tree)
        self.assertEqual(outputs['gallery'], 'igames-gallery-%s-attempt-2.tar.gz' % tree)
        self.assertEqual(json.loads(outputs['browser-jobs']), browser_jobs('critical'))

    def test_a_pull_request_with_documents_only_says_so(self):
        repository = Repository(self)
        repository.write('docs/guide.md', '# Guide\n\nMore.\n')
        repository.commit('change')
        outputs = self.run_script(repository, '--scope', 'critical', '--base', repository.git('rev-parse', 'main'),
                                  '--head', repository.git('rev-parse', 'HEAD'))
        self.assertEqual(outputs['documents-only'], 'true')

    def test_a_manual_run_without_revisions_or_scope_gets_the_normal_checks_and_the_full_set(self):
        repository = Repository(self)
        outputs = self.run_script(repository, '--scope', '', '--base', '', '--head', '')
        self.assertEqual((outputs['documents-only'], outputs['scope']), ('false', 'full'))
        self.assertEqual(self.run_script(repository, '--scope', 'everything')['scope'], 'full')


if __name__ == '__main__':
    unittest.main()
