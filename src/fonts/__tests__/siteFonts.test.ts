/** @jest-environment node */
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

import { compileSass } from '../../../tests/helpers/sass'
import { siteFontFiles } from '../siteFonts'

const publicFolder = path.resolve(__dirname, '../../../public')
const fontFolder = path.join(publicFolder, 'fonts')

function readFontFaces(): string[] {
  const css = compileSass(`@use 'fonts';`)
  return [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((match) => match[1] ?? '')
}

function webFontFaces(): string[] {
  return readFontFaces().filter((face) => face.includes('url('))
}

describe('site fonts', () => {
  it.each(siteFontFiles)('names %s after the hash of its bytes', (file) => {
    const bytes = readFileSync(path.join(publicFolder, file))
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 10)

    expect(path.basename(file)).toMatch(new RegExp(`\\.${hash}\\.woff2$`))
  })

  it('preloads each file that a font face uses, and no other', () => {
    const faceFiles = new Set(
      webFontFaces().map((face) => /url\("?([^")]+)"?\)/.exec(face)?.[1] ?? ''),
    )

    expect([...faceFiles].sort()).toEqual([...siteFontFiles].sort())
  })

  it('keeps no font file that the site does not use', () => {
    const servedFiles = readdirSync(fontFolder)
      .filter((name) => name.endsWith('.woff2'))
      .map((name) => `/fonts/${name}`)

    expect(servedFiles.sort()).toEqual([...siteFontFiles].sort())
  })

  it('gives each web font face the display value optional', () => {
    const faces = webFontFaces()

    expect(faces.length).toBeGreaterThan(0)
    expect(faces.filter((face) => !/font-display:\s*optional/.test(face))).toEqual([])
  })

  it('ships the licence of each family next to its files', () => {
    const families = new Set(
      webFontFaces().map((face) =>
        (/font-family:\s*"?([^";]+)"?/.exec(face)?.[1] ?? '').toLowerCase().replaceAll(' ', '-'),
      ),
    )
    const licences = readdirSync(path.join(fontFolder, 'licenses'))

    expect([...families].sort().map((family) => `${family}-OFL.txt`)).toEqual(licences.sort())
  })
})
