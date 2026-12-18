"""Plan one run of the checks: which checks run, the names of the two build results and the browser jobs.

The first job of a workflow runs this before any code of the change runs. It
needs Git and Python only, so the job ends in a few seconds. The names hold
the Git tree that the run builds and the attempt of this plan. Each later job
reads the names from this plan, so each job of one attempt tests the same
bytes, and a rerun of a failed job finds the bytes of the attempt it belongs to.
"""
import argparse
import json
import os
import subprocess
import sys

from release_candidate import SCOPES, browser_jobs, gallery_name, package_name


def is_document(path):
    """A document is README.md or a Markdown file under docs/."""
    return path == 'README.md' or (path.startswith('docs/') and path.endswith('.md'))


def git(*arguments):
    return subprocess.run(('git',) + arguments, check=True, capture_output=True, text=True).stdout


def changed_paths(base, head):
    """Each path that the change touches. With no rename detection a moved file gives both of its paths."""
    return [path for path in git('diff', '--no-renames', '--name-only', '-z', '%s...%s' % (base, head)).split('\0')
            if path]


def select_checks(base, head):
    """Documents only, with the reason. Each case that is not certain gets the normal checks."""
    if not base or not head:
        return False, 'no pull request revisions, so the normal checks run'
    try:
        paths = changed_paths(base, head)
    except (OSError, subprocess.CalledProcessError):
        return False, 'git could not read the diff, so the normal checks run'
    if not paths:
        return False, 'the diff is empty, so the normal checks run'
    others = [path for path in paths if not is_document(path)]
    if others:
        return False, '%d of %d changed paths are not documents, for example %s' % (len(others), len(paths), others[0])
    return True, 'each of the %d changed paths is a document' % len(paths)


def plan(scope, base, head, attempt, tree):
    documents_only, reason = select_checks(base, head)
    return {
        'documents-only': 'true' if documents_only else 'false',
        'scope': scope,
        'tree': tree,
        'package': package_name(tree, attempt),
        'gallery': gallery_name(tree, attempt),
        'browser-jobs': json.dumps(browser_jobs(scope), separators=(',', ':')),
    }, reason


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--scope', default='')
    parser.add_argument('--base', default='')
    parser.add_argument('--head', default='')
    options = parser.parse_args()
    scope = options.scope if options.scope in SCOPES else 'full'
    outputs, reason = plan(scope, options.base, options.head, int(os.environ.get('GITHUB_RUN_ATTEMPT') or '1'),
                           git('rev-parse', 'HEAD^{tree}').strip())
    with open(os.environ.get('GITHUB_OUTPUT') or os.devnull, 'a', encoding='utf-8') as target:
        for name, value in outputs.items():
            target.write('%s=%s\n' % (name, value))
    print(reason, file=sys.stderr)
    print('documents-only=%s scope=%s package=%s' % (outputs['documents-only'], scope, outputs['package']))


if __name__ == '__main__':
    main()
