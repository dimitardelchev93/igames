/** @jest-environment node */
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

import { pictureEntries, pictureVariantWidths } from '../entries/catalogue/pictures'

const contentFolder = path.resolve(__dirname, '..')
const pictureFolder = path.join(contentFolder, 'assets/games')

/**
 * The width and height of a lossy or extended WebP file, read from its header.
 */
function readWebpSize(file: string): { width: number; height: number } {
  const bytes = readFileSync(file)
  expect(bytes.toString('ascii', 0, 4)).toBe('RIFF')
  expect(bytes.toString('ascii', 8, 12)).toBe('WEBP')
  const chunk = bytes.toString('ascii', 12, 16)
  if (chunk === 'VP8X') {
    return { width: 1 + bytes.readUIntLE(24, 3), height: 1 + bytes.readUIntLE(27, 3) }
  }
  if (chunk === 'VP8 ') {
    return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff }
  }
  throw new Error(`${file} has the WebP chunk ${chunk}, which this test does not read.`)
}

describe('the picture files', () => {
  it('hold the two variants of each picture and nothing else', () => {
    const expected = pictureEntries.flatMap(({ id }) =>
      pictureVariantWidths.map((width) => `${id}-${width}.webp`),
    )

    expect(readdirSync(pictureFolder).sort()).toEqual([...expected].sort())
  })

  it('have the width and height of their record', () => {
    for (const picture of pictureEntries) {
      expect(picture.variants.map(({ width }) => width)).toEqual([...pictureVariantWidths])
      for (const { width } of picture.variants) {
        expect(readWebpSize(path.join(pictureFolder, `${picture.id}-${width}.webp`))).toEqual({
          width,
          height: (width * picture.height) / picture.width,
        })
      }
      expect(readWebpSize(path.join(pictureFolder, `${picture.id}-330.webp`))).toEqual({
        width: picture.width,
        height: picture.height,
      })
    }
  })

  it('give each record the files named by its ID', () => {
    const source = readFileSync(path.join(contentFolder, 'entries/catalogue/pictures.ts'), 'utf8')
    const files = new Map(
      [...source.matchAll(/^import (\w+) from '\.\.\/\.\.\/assets\/games\/([\w-]+\.webp)'$/gm)].map(
        ([, name, file]) => [name, file],
      ),
    )
    const records = [...source.matchAll(/pictureEntry\(\s*'([\w-]+)',\s*(\w+),\s*(\w+),?\s*\)/g)]

    expect(records.map(([, id]) => id)).toEqual(pictureEntries.map(({ id }) => id))
    for (const [, id, narrow, wide] of records) {
      expect([files.get(narrow ?? ''), files.get(wide ?? '')]).toEqual([
        `${id}-240.webp`,
        `${id}-330.webp`,
      ])
    }
  })
})
