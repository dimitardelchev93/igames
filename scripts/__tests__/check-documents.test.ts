/**
 * @jest-environment node
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'

const script = resolve(__dirname, '../check-documents.mts')
const folders: string[] = []

function checkDocuments(files: Record<string, string>): {
  status: number | null
  faults: string[]
} {
  const folder = mkdtempSync(join(tmpdir(), 'check-documents-'))
  folders.push(folder)
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(folder, path)), { recursive: true })
    writeFileSync(join(folder, path), text)
  }
  const result = spawnSync(process.execPath, [script, folder], { encoding: 'utf8' })
  return { status: result.status, faults: result.stderr.trim().split('\n').filter(Boolean) }
}

afterAll(() => {
  for (const folder of folders) {
    rmSync(folder, { recursive: true, force: true })
  }
})

describe('check of the documents', () => {
  it('accepts links to files and headings that are there', () => {
    const { status, faults } = checkDocuments({
      'README.md': [
        '# Project',
        '[guide](docs/guide.md), [set-up](docs/guide.md#set-up-and-run), [source](src/page.ts)',
        '[second](docs/guide.md#notes-1), [here](#project), [site](https://example.com/missing)',
        '```',
        '[not a link](docs/none.md)',
        '```',
        'Code: `[not a link](docs/none.md)`',
      ].join('\n'),
      'docs/guide.md':
        '# Guide\n\n## Set-up, and `run`\n\n## Notes\n\n## Notes\n\n[up](../README.md#project)\n',
      'src/page.ts': 'export const page = 1\n',
    })

    expect(faults).toEqual([])
    expect(status).toBe(0)
  })

  it('reports a missing file, a missing heading and a link out of the repository', () => {
    const { status, faults } = checkDocuments({
      'README.md': '# Project\n\n[gone](docs/gone.md)\n[heading](docs/guide.md#no-such-heading)\n',
      'docs/guide.md': '# Guide\n\n[outside](../../elsewhere.md)\n',
    })

    expect(faults).toEqual([
      'README.md:3: the link docs/gone.md goes to a file that does not exist',
      'README.md:4: the link docs/guide.md#no-such-heading names a heading that docs/guide.md does not have',
      'docs/guide.md:3: the link ../../elsewhere.md goes out of the repository',
    ])
    expect(status).toBe(1)
  })
})
