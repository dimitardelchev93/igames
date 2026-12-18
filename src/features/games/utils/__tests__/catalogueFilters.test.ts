import { catalogueAddressParameters } from '@/config/catalogueAddress'
import { fixtureCatalogue } from '@/features/games/fixtures/catalogueFixtures'
import { getCatalogue } from '@/content/catalogueLoader'
import type { CatalogueFilters } from '@/features/games/types/catalogue'

import {
  defaultCatalogueFilters,
  parseCatalogueFilters,
  writeCatalogueFilters,
} from '../catalogueFilters'

function parse(query: string): CatalogueFilters {
  return parseCatalogueFilters(new URLSearchParams(query), fixtureCatalogue)
}

describe('the address state', () => {
  it('writes the default state as an empty query', () => {
    expect(writeCatalogueFilters(defaultCatalogueFilters, fixtureCatalogue)).toBe('')
    expect(parse('')).toEqual({ category: 'all', suppliers: [], sort: 'recommended', shown: 20 })
  })

  it('writes each part in a fixed order, suppliers in list order with raw commas', async () => {
    const catalogue = await getCatalogue('en')
    const filters: CatalogueFilters = {
      category: 'jackpots',
      suppliers: ['red-tiger', 'novomatic', 'netent', 'red-tiger'],
      sort: 'a-z',
      shown: 40,
    }

    expect(writeCatalogueFilters({ ...filters, shown: 20 }, catalogue)).toBe(
      'category=jackpots&suppliers=netent,red-tiger,novomatic&sort=a-z',
    )
    expect(writeCatalogueFilters({ ...defaultCatalogueFilters, shown: 40 }, catalogue)).toBe(
      'shown=40',
    )
  })

  it('reads a written state back as the same state', async () => {
    const catalogue = await getCatalogue('en')
    const filters: CatalogueFilters = {
      category: 'all',
      suppliers: ['pragmatic-play', 'red-tiger'],
      sort: 'newest',
      shown: 40,
    }
    const written = writeCatalogueFilters(filters, catalogue)

    expect(written).toBe('suppliers=pragmatic-play,red-tiger&sort=newest&shown=40')
    expect(parseCatalogueFilters(new URLSearchParams(written), catalogue)).toEqual(filters)
  })

  it('keeps the maker with no row through a round trip', async () => {
    const catalogue = await getCatalogue('en')
    const filters = parseCatalogueFilters(new URLSearchParams('suppliers=novomatic'), catalogue)

    expect(filters.suppliers).toEqual(['novomatic'])
    expect(writeCatalogueFilters(filters, catalogue)).toBe('suppliers=novomatic')
  })

  it('reads a comma that is written raw or encoded', () => {
    expect(parse('suppliers=beta-studio%2Calpha-games').suppliers).toEqual([
      'alpha-games',
      'beta-studio',
    ])
    expect(parse('suppliers=beta-studio,alpha-games').suppliers).toEqual([
      'alpha-games',
      'beta-studio',
    ])
  })

  it('reads the state from the search params of a page on the server', () => {
    expect(
      parseCatalogueFilters(
        { category: 'hot', sort: 'z-a', suppliers: ['alpha-games', 'beta-studio'], game: 'zeta' },
        fixtureCatalogue,
      ),
    ).toEqual({ category: 'hot', suppliers: [], sort: 'z-a', shown: 20 })
  })

  it('ignores each parameter that is not its own', () => {
    expect(parse('game=zeta&lang=fi&category=hot')).toEqual({
      ...defaultCatalogueFilters,
      category: 'hot',
    })
  })

  it.each([
    'category=no-such-list',
    'category=',
    'category=hot&category=table',
    'category=HOT',
    'sort=price',
    'sort=a-z&sort=z-a',
    'sort=',
    'shown=abc',
    'shown=-40',
    'shown=4.5',
    'shown=',
    'shown=20&shown=40',
    'suppliers=',
    'suppliers=alpha-games&suppliers=beta-studio',
    'suppliers=no-such-maker',
  ])('gives the default for the broken value in %s', (query) => {
    expect(parse(query)).toEqual(defaultCatalogueFilters)
  })

  it('drops an unknown or repeated supplier ID and keeps the others', () => {
    expect(parse('suppliers=beta-studio,no-such-maker,beta-studio,,').suppliers).toEqual([
      'beta-studio',
    ])
  })

  it('holds the loaded count from 20 to the result count', async () => {
    const catalogue = await getCatalogue('en')
    const read = (query: string) =>
      parseCatalogueFilters(new URLSearchParams(query), catalogue).shown

    expect(read('shown=5')).toBe(20)
    expect(read('shown=33')).toBe(33)
    expect(read('shown=999')).toBe(73)
    expect(read('category=roulette&shown=40')).toBe(20)
  })
})

describe('the parameter names of the address', () => {
  it('writes only names that the language proxy serves from the state route', async () => {
    const catalogue = await getCatalogue('en')
    const written = writeCatalogueFilters(
      { category: 'jackpots', suppliers: ['red-tiger'], sort: 'a-z', shown: 40 },
      catalogue,
    )
    const names = [...new URLSearchParams(written).keys()]

    expect(names).toEqual(['category', 'suppliers', 'sort'])
    for (const name of names) expect(catalogueAddressParameters).toContain(name)
    expect(catalogueAddressParameters).toContain('shown')
  })

  it.each([
    ['category', 'jackpots'],
    ['suppliers', 'red-tiger'],
    ['sort', 'z-a'],
    ['shown', '40'],
  ])('reads %s, a name of the proxy list', async (name, value) => {
    const catalogue = await getCatalogue('en')
    const filters = parseCatalogueFilters(new URLSearchParams({ [name]: value }), catalogue)

    expect(catalogueAddressParameters).toContain(name)
    expect(filters).not.toEqual(defaultCatalogueFilters)
  })
})
