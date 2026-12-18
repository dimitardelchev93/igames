import { execFileSync } from 'node:child_process'

type Selection = Readonly<{ documentsOnly: boolean; reason: string }>

/**
 * A pull request that changes only documents needs no build, container or
 * browser test. A document is README.md or a Markdown file under docs/.
 */
function isDocument(path: string): boolean {
  return path === 'README.md' || (path.startsWith('docs/') && path.endsWith('.md'))
}

/**
 * Each path that the pull request touches. Rename detection is off, so a
 * renamed file gives its old path and its new path, and a file that moves
 * out of or into docs/ is not a documents-only change.
 */
function readChangedPaths(base: string, head: string): string[] {
  const output = execFileSync(
    'git',
    ['diff', '--no-renames', '--name-only', '-z', `${base}...${head}`],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  )
  return output.split('\0').filter((path) => path !== '')
}

/**
 * The normal checks are the answer for each case that is not certain: no
 * revisions (a manual run), a diff that git cannot make, or an empty diff.
 */
function selectChecks(base: string | undefined, head: string | undefined): Selection {
  if (!base || !head) {
    return { documentsOnly: false, reason: 'no pull request revisions, so the normal checks run' }
  }
  let paths: string[]
  try {
    paths = readChangedPaths(base, head)
  } catch {
    return { documentsOnly: false, reason: 'git could not read the diff, so the normal checks run' }
  }
  if (paths.length === 0) {
    return { documentsOnly: false, reason: 'the diff is empty, so the normal checks run' }
  }
  const otherPaths = paths.filter((path) => !isDocument(path))
  if (otherPaths.length > 0) {
    return {
      documentsOnly: false,
      reason: `${otherPaths.length} of ${paths.length} changed paths are not documents, for example ${otherPaths[0]}`,
    }
  }
  return { documentsOnly: true, reason: `each of the ${paths.length} changed paths is a document` }
}

const [base, head] = process.argv.slice(2)
const { documentsOnly, reason } = selectChecks(base, head)
console.error(reason)
console.log(`documents-only=${documentsOnly}`)
