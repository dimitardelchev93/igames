/** @jest-environment node */
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

import { englishDictionary } from '@/i18n/dictionaries/en'
import { languages } from '@/i18n/languages'

import { resolveEntry } from '../contentEntry'
import { footerEntry, footerLinkKeys } from '../entries/footer'
import { getSectionContent } from '../sectionContent'

const sourceFolder = path.resolve(__dirname, '../..')

function clientFiles(): string[] {
  return readdirSync(sourceFolder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name))
    .map((entry) => path.join(entry.parentPath, entry.name))
    .filter((file) => !file.includes('__tests__'))
    .filter((file) => /^\s*['"]use client['"]/m.test(readFileSync(file, 'utf8')))
}

describe('the content layer', () => {
  it('gives the footer the same fields in each language', () => {
    const [first, ...others] = languages.map((language) =>
      Object.keys(footerEntry.localized[language]).sort(),
    )
    for (const fields of others) expect(fields).toEqual(first)
  })

  it('resolves an entry to its shared fields and the fields of one language', async () => {
    const finnish = await getSectionContent('footer', 'fi')

    expect(finnish).toEqual(resolveEntry(footerEntry, 'fi'))
    expect(finnish.intro).toBe(footerEntry.localized.fi.intro)
    expect(finnish.marks.map(({ label }) => label)).toEqual(['GCB', '18+', 'Peluuri.fi'])
    expect(finnish.markLinks.ageLimit.description).toBe('Vastuullinen pelaaminen')
    expect(finnish.copyrightHolder).toBe('Test')
  })

  it('keeps the English footer text of the reference intro', async () => {
    expect((await getSectionContent('footer', 'en')).intro).toBe(
      'Every possibility starts with a first move. Play clearly and responsibly.',
    )
  })

  it('places each footer link once, with a label in the dictionary', () => {
    const placed = footerEntry.shared.linkGroups.flatMap(({ links }) => links)

    expect([...placed].sort()).toEqual([...footerLinkKeys].sort())
    for (const key of placed) expect(englishDictionary.footer[key]).toEqual(expect.any(String))
  })

  it('makes no claim of a licence or of real play in any language', () => {
    for (const language of languages) {
      const { legal } = footerEntry.localized[language]
      expect(legal).not.toMatch(/operates under|licensed by|Curaçao/i)
    }
    expect(footerEntry.localized.en.legal).toMatch(/no gambling licence/)
  })

  it('is not imported by a client component', () => {
    const readers = clientFiles().filter((file) => /@\/content\//.test(readFileSync(file, 'utf8')))

    expect(readers.map((file) => path.relative(sourceFolder, file))).toEqual([])
  })
})
