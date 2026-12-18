/** @jest-environment node */
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

import { englishDictionary } from '../dictionaries/en'
import { finnishDictionary } from '../dictionaries/fi'
import { getDictionary } from '../dictionaryLoader'

type TextTree = Readonly<{ [key: string]: string | TextTree }>

function keyPaths(tree: TextTree, prefix = ''): string[] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string' ? [`${prefix}${key}`] : keyPaths(value, `${prefix}${key}.`),
  )
}

function groupNames(tree: TextTree): string[] {
  return Object.keys(tree).sort()
}

function texts(tree: TextTree): string[] {
  return Object.values(tree).flatMap((value) =>
    typeof value === 'string' ? [value] : texts(value),
  )
}

const sourceFolder = path.resolve(__dirname, '../..')

function sourceFiles(): string[] {
  return readdirSync(sourceFolder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name))
    .map((entry) => path.join(entry.parentPath, entry.name))
    .filter((file) => !file.includes('__tests__'))
}

describe('dictionaries', () => {
  it('have the same keys in English and Finnish', () => {
    expect(keyPaths(finnishDictionary).sort()).toEqual(keyPaths(englishDictionary).sort())
  })

  it('group the keys by feature', () => {
    expect(groupNames(englishDictionary)).toEqual([
      'account',
      'article',
      'catalogue',
      'common',
      'footer',
      'header',
      'promotions',
      'providers',
    ])
    expect(groupNames(finnishDictionary)).toEqual(groupNames(englishDictionary))
  })

  it('hold no empty text', () => {
    expect(texts(englishDictionary).filter((text) => text.trim() === '')).toEqual([])
    expect(texts(finnishDictionary).filter((text) => text.trim() === '')).toEqual([])
  })

  it('keep the English text of the pages as it was', () => {
    expect(englishDictionary.catalogue.heading).toBe('Casino Games')
    expect(englishDictionary.common.siteTitle).toBe('Games')
    expect(englishDictionary.common.siteDescription).toBe('Browse the games catalogue.')
    expect(englishDictionary.common.notFoundHeading).toBe('Page not found')
    expect(englishDictionary.common.pageNames.home).toBe('Homepage')
    expect(englishDictionary.common.pageNames.games).toBe('Casino Games')
  })

  it('give each language its own dictionary', () => {
    expect(getDictionary('en')).toBe(englishDictionary)
    expect(getDictionary('fi')).toBe(finnishDictionary)
    expect(getDictionary('fi').catalogue.heading).toBe('Kasinopelit')
  })

  it('are not imported by a client component', () => {
    const clientFiles = sourceFiles().filter((file) =>
      /^\s*['"]use client['"]/m.test(readFileSync(file, 'utf8')),
    )
    const readers = clientFiles.filter((file) =>
      /@\/i18n\/(dictionaryLoader|dictionaries\/)/.test(readFileSync(file, 'utf8')),
    )
    expect(clientFiles.length).toBeGreaterThan(0)
    expect(readers.map((file) => path.relative(sourceFolder, file))).toEqual([])
  })
})
