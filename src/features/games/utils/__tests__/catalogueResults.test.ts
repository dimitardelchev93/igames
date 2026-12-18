import { fixtureCatalogue, gameIds } from '@/features/games/fixtures/catalogueFixtures'
import { getCatalogue } from '@/content/catalogueLoader'
import type { CatalogueFilters } from '@/features/games/types/catalogue'

import {
  CATALOGUE_PAGE_SIZE,
  countGames,
  getCatalogueResults,
  getNextShownCount,
  holdShownCount,
} from '../catalogueResults'

const allGames: CatalogueFilters = {
  category: 'all',
  suppliers: [],
  sort: 'recommended',
  shown: 20,
}

describe('paging of the catalogue', () => {
  it('shows 20, then up to 20 more for each press, ending at 73 with no duplicate', async () => {
    const catalogue = await getCatalogue('en')
    const steps = [20, 40, 60, 73].map((shown) =>
      getCatalogueResults(catalogue, { ...allGames, shown }),
    )

    expect(steps.map(({ visible }) => visible.length)).toEqual([20, 40, 60, 73])
    expect(steps.map(({ total }) => total)).toEqual([73, 73, 73, 73])
    expect(steps.map(({ nextShown }) => nextShown)).toEqual([40, 60, 73, 73])
    expect(steps.map(({ hasMore }) => hasMore)).toEqual([true, true, true, false])
    expect(new Set(gameIds(steps[3]!.visible)).size).toBe(73)
  })

  it('takes the visible part from the start of the same ordered list', () => {
    const results = getCatalogueResults(fixtureCatalogue, { ...allGames, sort: 'a-z', shown: 20 })

    expect(results.total).toBe(8)
    expect(results.visible).toEqual(results.games)
    expect(results.hasMore).toBe(false)
    expect(gameIds(results.visible).slice(0, 2)).toEqual(['10-bells', 'alpha-9'])
  })

  it('gives an empty result with no more to load', () => {
    expect(
      getCatalogueResults(fixtureCatalogue, {
        ...allGames,
        category: 'table',
        suppliers: ['gamma-works'],
      }),
    ).toEqual({ games: [], total: 0, visible: [], hasMore: false, nextShown: 0 })
  })
})

describe('the loaded count', () => {
  it('has a page size of 20', () => {
    expect(CATALOGUE_PAGE_SIZE).toBe(20)
  })

  it.each([
    [0, 73, 20],
    [20, 73, 20],
    [33, 73, 33],
    [40, 73, 40],
    [500, 73, 73],
    [60, 5, 20],
    [Number.NaN, 73, 20],
  ])('holds %s with %s results at %s', (shown, total, held) => {
    expect(holdShownCount(shown, total)).toBe(held)
  })

  it.each([
    [20, 73, 40],
    [60, 73, 73],
    [73, 73, 73],
    [5, 5, 5],
  ])('goes from %s with %s results to %s', (shown, total, next) => {
    expect(getNextShownCount(shown, total)).toBe(next)
  })
})

describe('countGames', () => {
  it('counts the result of a state that is not applied yet', () => {
    expect(countGames(fixtureCatalogue, { category: 'hot', suppliers: [] })).toBe(3)
    expect(countGames(fixtureCatalogue, { category: 'hot', suppliers: ['beta-studio'] })).toBe(1)
    expect(countGames(fixtureCatalogue, { category: 'all', suppliers: ['gamma-works'] })).toBe(0)
  })

  it('counts the 73 games, and 0 for the maker with no row', async () => {
    const catalogue = await getCatalogue('en')

    expect(countGames(catalogue, { category: 'all', suppliers: [] })).toBe(73)
    expect(countGames(catalogue, { category: 'all', suppliers: ['novomatic'] })).toBe(0)
  })
})
