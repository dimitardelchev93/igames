import { fixtureCatalogue } from '@/features/games/fixtures/catalogueFixtures'
import type { CatalogueFilters } from '@/features/games/types/catalogue'

import {
  withCategory,
  withNextPage,
  withoutFilters,
  withoutSupplier,
  withoutSuppliers,
  withSort,
  withSupplierToggled,
} from '../catalogueFilterChanges'
import { defaultCatalogueFilters } from '../catalogueFilters'

const loaded: CatalogueFilters = {
  category: 'hot',
  suppliers: ['beta-studio'],
  sort: 'a-z',
  shown: 40,
}

describe('changes of the catalogue filters', () => {
  it('starts again from the first page on each change but Load More', () => {
    expect(withCategory(loaded, 'table').shown).toBe(20)
    expect(withSupplierToggled(loaded, 'alpha-games', fixtureCatalogue).shown).toBe(20)
    expect(withoutSupplier(loaded, 'beta-studio').shown).toBe(20)
    expect(withoutSuppliers(loaded).shown).toBe(20)
    expect(withoutFilters(loaded).shown).toBe(20)
    expect(withSort(loaded, 'newest').shown).toBe(20)
  })

  it('keeps the checked suppliers in the order of the supplier list', () => {
    const checked = withSupplierToggled(loaded, 'alpha-games', fixtureCatalogue)

    expect(checked.suppliers).toEqual(['alpha-games', 'beta-studio'])
    expect(withSupplierToggled(checked, 'alpha-games', fixtureCatalogue).suppliers).toEqual([
      'beta-studio',
    ])
  })

  it('removes one supplier, or each supplier, and keeps the category', () => {
    expect(withoutSupplier(loaded, 'beta-studio')).toEqual({ ...loaded, suppliers: [], shown: 20 })
    expect(withoutSuppliers(loaded)).toEqual({ ...loaded, suppliers: [], shown: 20 })
  })

  it('clears the category and the suppliers of an empty result and keeps the sort order', () => {
    expect(withoutFilters(loaded)).toEqual({ ...defaultCatalogueFilters, sort: 'a-z' })
  })

  it('loads up to one more page and ends at the result count', () => {
    const everyGame = { ...defaultCatalogueFilters, shown: 1 }

    expect(withNextPage(everyGame, fixtureCatalogue).shown).toBe(8)
    expect(withNextPage({ ...everyGame, shown: 8 }, fixtureCatalogue).shown).toBe(8)
  })
})
