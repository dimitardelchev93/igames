import { fixtureCatalogue, gameIds } from '@/features/games/fixtures/catalogueFixtures'

import { filterGames } from '../gameFiltering'
import { getFilterFormSuppliers } from '../filterFormSuppliers'

describe('filterGames', () => {
  it('gives each game for the category that selects each game and no supplier', () => {
    expect(gameIds(filterGames(fixtureCatalogue, { category: 'all', suppliers: [] }))).toEqual([
      'zeta',
      'alpha-10',
      'alpha-9',
      'kings-luck',
      'kings-luck-2',
      'kingdom',
      '10-bells',
      'apple-tree',
    ])
  })

  it('selects the subset of a category in the Recommended order', () => {
    expect(gameIds(filterGames(fixtureCatalogue, { category: 'hot', suppliers: [] }))).toEqual([
      'zeta',
      'kings-luck',
      'kingdom',
    ])
  })

  it('forms a union of the checked suppliers', () => {
    expect(
      gameIds(
        filterGames(fixtureCatalogue, {
          category: 'all',
          suppliers: ['alpha-games', 'beta-studio'],
        }),
      ),
    ).toHaveLength(8)
    expect(
      gameIds(filterGames(fixtureCatalogue, { category: 'all', suppliers: ['beta-studio'] })),
    ).toEqual(['alpha-10', 'kings-luck', 'kings-luck-2', 'apple-tree'])
  })

  it('takes the supplier union inside the category', () => {
    expect(
      gameIds(filterGames(fixtureCatalogue, { category: 'table', suppliers: ['beta-studio'] })),
    ).toEqual(['kings-luck'])
  })

  it('ignores an unknown supplier and an unknown category', () => {
    expect(
      gameIds(filterGames(fixtureCatalogue, { category: 'hot', suppliers: ['no-such-maker'] })),
    ).toEqual(['zeta', 'kings-luck', 'kingdom'])
    expect(filterGames(fixtureCatalogue, { category: 'no-such-list', suppliers: [] })).toHaveLength(
      8,
    )
  })

  it('gives an empty result when no game matches', () => {
    expect(
      filterGames(fixtureCatalogue, { category: 'table', suppliers: ['gamma-works'] }),
    ).toEqual([])
  })

  it('gives no game for a known supplier with no row, and adds a second supplier as a union', () => {
    expect(filterGames(fixtureCatalogue, { category: 'all', suppliers: ['gamma-works'] })).toEqual(
      [],
    )
    expect(
      gameIds(
        filterGames(fixtureCatalogue, {
          category: 'hot',
          suppliers: ['gamma-works', 'alpha-games'],
        }),
      ),
    ).toEqual(['zeta', 'kingdom'])
  })
})

describe('getFilterFormSuppliers', () => {
  it('leaves out a supplier with no row in the filter form', () => {
    expect(getFilterFormSuppliers(fixtureCatalogue).map(({ id }) => id)).toEqual([
      'alpha-games',
      'beta-studio',
    ])
  })
})
