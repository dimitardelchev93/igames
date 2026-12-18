import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'

/**
 * Checks the local links of README.md and of each Markdown file under docs/:
 * the file of a link must be in the repository, and the anchor of a link must
 * be a heading of that file. Links to other sites are not opened.
 */
function listDocuments(root: string): string[] {
  const documents = existsSync(join(root, 'README.md')) ? ['README.md'] : []
  const visit = (directory: string): void => {
    for (const name of readdirSync(join(root, directory)).sort()) {
      const path = join(directory, name)
      if (statSync(join(root, path)).isDirectory()) {
        visit(path)
      } else if (name.endsWith('.md')) {
        documents.push(path)
      }
    }
  }
  if (existsSync(join(root, 'docs'))) {
    visit('docs')
  }
  return documents
}

/** The lines of a document, with the lines of code blocks emptied. */
function readLinesOutsideCodeBlocks(text: string): string[] {
  let fence: string | null = null
  return text.split('\n').map((line) => {
    const marker = line.match(/^\s*(```+|~~~+)/)?.[1]
    if (fence !== null) {
      if (marker?.startsWith(fence)) {
        fence = null
      }
      return ''
    }
    if (marker !== undefined) {
      fence = marker
      return ''
    }
    return line
  })
}

/** A link in a code span is an example, not a link. */
function removeCodeSpans(line: string): string {
  return line.replace(/`[^`]*`/g, '')
}

/** The anchor that GitHub gives a heading. A repeated heading gets -1, -2 and so on. */
function readAnchors(text: string): Set<string> {
  const anchors = new Set<string>()
  const counts = new Map<string, number>()
  for (const line of readLinesOutsideCodeBlocks(text)) {
    const heading = line.match(/^#{1,6}\s+(.*?)\s*#*\s*$/)?.[1]
    if (heading === undefined) {
      continue
    }
    const slug = heading
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]/gu, '')
      .replace(/\s/g, '-')
    const count = counts.get(slug) ?? 0
    counts.set(slug, count + 1)
    anchors.add(count === 0 ? slug : `${slug}-${count}`)
  }
  return anchors
}

function isOtherSite(target: string): boolean {
  return /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('//')
}

function findDocumentFaults(root: string): string[] {
  const faults: string[] = []
  const anchorsByFile = new Map<string, Set<string>>()
  const anchorsOf = (path: string): Set<string> => {
    const known = anchorsByFile.get(path)
    if (known !== undefined) {
      return known
    }
    const anchors = readAnchors(readFileSync(join(root, path), 'utf8'))
    anchorsByFile.set(path, anchors)
    return anchors
  }

  for (const document of listDocuments(root)) {
    const lines = readLinesOutsideCodeBlocks(readFileSync(join(root, document), 'utf8')).map(
      removeCodeSpans,
    )
    lines.forEach((line, index) => {
      for (const match of line.matchAll(/\[[^\]]*\]\(\s*<?([^)\s>]*)>?(?:\s+"[^"]*")?\s*\)/g)) {
        const target = match[1] ?? ''
        if (target === '' || isOtherSite(target)) {
          continue
        }
        const [rawPath = '', anchor] = target.split('#')
        const place = `${document}:${index + 1}`
        const path = decodeURIComponent(rawPath)
        const file = path === '' ? document : relative(root, resolve(root, dirname(document), path))
        if (file.startsWith('..') || file.startsWith(sep)) {
          faults.push(`${place}: the link ${target} goes out of the repository`)
        } else if (!existsSync(join(root, file))) {
          faults.push(`${place}: the link ${target} goes to a file that does not exist`)
        } else if (anchor !== undefined && anchor !== '' && file.endsWith('.md')) {
          if (!anchorsOf(file).has(decodeURIComponent(anchor).toLowerCase())) {
            faults.push(`${place}: the link ${target} names a heading that ${file} does not have`)
          }
        }
      }
    })
  }
  return faults
}

const root = resolve(process.argv[2] ?? '.')
const faults = findDocumentFaults(root)
for (const fault of faults) {
  console.error(fault)
}
console.log(`${listDocuments(root).length} documents checked, ${faults.length} link faults`)
process.exitCode = faults.length === 0 ? 0 : 1
