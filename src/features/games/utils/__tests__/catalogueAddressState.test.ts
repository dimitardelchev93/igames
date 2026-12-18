import { getCatalogue } from '@/content/catalogueLoader'
import { fixtureCatalogue } from '@/features/games/fixtures/catalogueFixtures'
import type { CatalogueFilters } from '@/features/games/types/catalogue'

import {
  type CatalogueAddressState,
  historyEntryFor,
  parseCatalogueAddressState,
  writeCatalogueAddressSearch,
} from '../catalogueAddressState'
import { defaultCatalogueFilters } from '../catalogueFilters'

const defaultState: CatalogueAddressState = {
  filters: defaultCatalogueFilters,
  openGameId: null,
}

function stateWith(
  filters: Partial<CatalogueFilters>,
  openGameId: string | null = null,
): CatalogueAddressState {
  return { filters: { ...defaultCatalogueFilters, ...filters }, openGameId }
}

describe('the address state of the Games page', () => {
  it('reads the open game, and a closed dialog for an unknown or repeated game', () => {
    const read = (query: string) =>
      parseCatalogueAddressState(new URLSearchParams(query), fixtureCatalogue).openGameId

    expect(read('game=kingdom')).toBe('kingdom')
    expect(read('game=unknown')).toBeNull()
    expect(read('game=Kingdom')).toBeNull()
    expect(read('game=kingdom&game=zeta')).toBeNull()
    expect(read('game=')).toBeNull()
    expect(read('')).toBeNull()
  })

  it('reads the filters as the filter parser does', () => {
    expect(
      parseCatalogueAddressState(new URLSearchParams('category=hot&sort=a-z'), fixtureCatalogue),
    ).toEqual(stateWith({ category: 'hot', sort: 'a-z' }))
  })

  it('writes the default state as no query, and keeps other parameters', () => {
    expect(writeCatalogueAddressSearch(defaultState, fixtureCatalogue, '')).toBe('')
    expect(
      writeCatalogueAddressSearch(defaultState, fixtureCatalogue, '?ref=news&category=hot'),
    ).toBe('?ref=news')
  })

  it('writes the catalogue part after the other parameters and the game last', async () => {
    const catalogue = await getCatalogue('en')
    const state = stateWith({ category: 'jackpots', suppliers: ['netent'] }, 'arcade-bomb')

    expect(writeCatalogueAddressSearch(state, catalogue, '?ref=news&game=old&sort=z-a')).toBe(
      '?ref=news&category=jackpots&suppliers=netent&game=arcade-bomb',
    )
  })

  it('leaves an unknown open game out of the address', () => {
    expect(writeCatalogueAddressSearch(stateWith({}, 'unknown'), fixtureCatalogue, '')).toBe('')
  })

  it('reads each written state back as the same state', async () => {
    const catalogue = await getCatalogue('fi')
    const state = stateWith(
      { category: 'jackpots', suppliers: ['netent', 'red-tiger'], sort: 'newest' },
      'arcade-bomb',
    )
    const search = writeCatalogueAddressSearch(state, catalogue, '')

    expect(parseCatalogueAddressState(new URLSearchParams(search), catalogue)).toEqual(state)
  })

  describe('history entries', () => {
    it.each([
      ['a category', { category: 'hot' }],
      ['a supplier', { suppliers: ['alpha-games'] }],
      ['the sort order', { sort: 'newest' as const }],
    ])('adds an entry for a change of %s', (_change, filters) => {
      expect(historyEntryFor(defaultState, stateWith(filters))).toBe('push')
    })

    it('replaces the entry for Load More and for the details dialog', () => {
      expect(historyEntryFor(defaultState, stateWith({ shown: 40 }))).toBe('replace')
      expect(historyEntryFor(defaultState, stateWith({}, 'zeta'))).toBe('replace')
      expect(historyEntryFor(stateWith({}, 'zeta'), defaultState)).toBe('replace')
    })

    it('adds an entry when the suppliers differ only in order or count', () => {
      expect(
        historyEntryFor(
          stateWith({ suppliers: ['alpha-games', 'beta-studio'] }),
          stateWith({ suppliers: ['alpha-games'] }),
        ),
      ).toBe('push')
    })
  })
})
