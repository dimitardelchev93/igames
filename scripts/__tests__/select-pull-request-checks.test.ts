/**
 * @jest-environment node
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'

const script = resolve(__dirname, '../select-pull-request-checks.mts')
const gitEnvironment = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' }

type Repository = Readonly<{
  git: (...args: string[]) => string
  write: (path: string, text: string) => void
}>

const repositories: string[] = []

/**
 * A repository with one commit on `main` and the branch `change` checked
 * out. It holds documents, a source file and a Markdown file outside docs/.
 */
function makeRepository(): Repository & { directory: string } {
  const directory = mkdtempSync(join(tmpdir(), 'select-checks-'))
  repositories.push(directory)
  const git = (...args: string[]): string =>
    execFileSync(
      'git',
      [
        '-c',
        'user.name=Test',
        '-c',
        'user.email=test@example.com',
        '-c',
        'commit.gpgsign=false',
        ...args,
      ],
      { cwd: directory, encoding: 'utf8', env: gitEnvironment },
    ).trim()
  const write = (path: string, text: string): void => {
    mkdirSync(dirname(join(directory, path)), { recursive: true })
    writeFileSync(join(directory, path), text)
  }

  git('init', '--quiet', '--initial-branch=main')
  write('README.md', '# Project\n')
  write('docs/guide.md', '# Guide\n')
  write('docs/notes.md', '# Notes\n')
  write('infra/README.md', '# Infrastructure\n')
  write('src/page.ts', 'export const page = 1\n')
  git('add', '.')
  git('commit', '--quiet', '--message=base')
  git('switch', '--quiet', '--create', 'change')
  return { directory, git, write }
}

function commitAndSelect(change: (repository: Repository) => void): string {
  const repository = makeRepository()
  change(repository)
  repository.git('add', '--all')
  repository.git('commit', '--quiet', '--allow-empty', '--message=change')
  return select(
    repository.directory,
    repository.git('rev-parse', 'main'),
    repository.git('rev-parse', 'HEAD'),
  )
}

function select(directory: string, ...revisions: string[]): string {
  return execFileSync(process.execPath, [script, ...revisions], {
    cwd: directory,
    encoding: 'utf8',
    env: gitEnvironment,
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim()
}

afterAll(() => {
  for (const directory of repositories) {
    rmSync(directory, { recursive: true, force: true })
  }
})

describe('selection of the pull request checks', () => {
  it.each<[string, (repository: Repository) => void]>([
    [
      'a change of README.md and of a file under docs/',
      ({ write }) => {
        write('README.md', '# Project\n\nMore.\n')
        write('docs/guide.md', '# Guide\n\nMore.\n')
      },
    ],
    [
      'a new document in a folder under docs/ and a deleted document',
      ({ git, write }) => {
        write('docs/topics/new.md', '# New\n')
        git('rm', '--quiet', 'docs/notes.md')
      },
    ],
    ['a rename inside docs/', ({ git }) => git('mv', 'docs/guide.md', 'docs/manual.md')],
  ])('skips the build and the browser tests for %s', (_name, change) => {
    expect(commitAndSelect(change)).toBe('documents-only=true')
  })

  it.each<[string, (repository: Repository) => void]>([
    [
      'a document and a source file',
      ({ write }) => {
        write('docs/guide.md', '# Guide\n\nMore.\n')
        write('src/page.ts', 'export const page = 2\n')
      },
    ],
    ['a source file only', ({ write }) => write('src/page.ts', 'export const page = 2\n')],
    ['a document that moves out of docs/', ({ git }) => git('mv', 'docs/guide.md', 'src/guide.md')],
    [
      'a Markdown file that moves into docs/',
      ({ git }) => git('mv', 'infra/README.md', 'docs/infra.md'),
    ],
    ['a Markdown file outside docs/', ({ write }) => write('infra/README.md', '# Changed\n')],
    [
      'a file under docs/ that is not Markdown',
      ({ write }) => write('docs/picture.svg', '<svg />\n'),
    ],
    ['a branch with no change', () => undefined],
  ])('runs the normal checks for %s', (_name, change) => {
    expect(commitAndSelect(change)).toBe('documents-only=false')
  })

  it('reads only the changes of the branch when main has moved on', () => {
    const { directory, git, write } = makeRepository()
    write('docs/guide.md', '# Guide\n\nMore.\n')
    git('commit', '--quiet', '--all', '--message=documents')
    git('switch', '--quiet', 'main')
    write('src/page.ts', 'export const page = 2\n')
    git('commit', '--quiet', '--all', '--message=code on main')

    expect(select(directory, git('rev-parse', 'main'), git('rev-parse', 'change'))).toBe(
      'documents-only=true',
    )
  })

  it('runs the normal checks when the revisions are missing or unknown', () => {
    const { directory } = makeRepository()

    expect(select(directory)).toBe('documents-only=false')
    expect(select(directory, 'no-such-revision', 'HEAD')).toBe('documents-only=false')
  })
})
