import type {
  Catalogue,
  CatalogueFilters,
  CategoryId,
  SortOrder,
  SupplierId,
} from '@/features/games/types/catalogue'

import { defaultCatalogueFilters } from './catalogueFilters'
import { CATALOGUE_PAGE_SIZE, getNextShownCount, countGames } from './catalogueResults'

/**
 * The changes that a visitor makes to the catalogue filters. A change of the
 * category, the suppliers or the sort order starts again from the first
 * page; only Load More changes the loaded count.
 */

function fromFirstPage(filters: CatalogueFilters): CatalogueFilters {
  return { ...filters, shown: CATALOGUE_PAGE_SIZE }
}

export function withCategory(filters: CatalogueFilters, category: CategoryId): CatalogueFilters {
  return fromFirstPage({ ...filters, category })
}

/**
 * Checks or unchecks one supplier. The checked suppliers stay in the order
 * of the supplier list, so one choice gives one address.
 */
export function withSupplierToggled(
  filters: CatalogueFilters,
  supplier: SupplierId,
  catalogue: Pick<Catalogue, 'suppliers'>,
): CatalogueFilters {
  const checked = new Set(filters.suppliers)
  if (checked.has(supplier)) checked.delete(supplier)
  else checked.add(supplier)
  return fromFirstPage({
    ...filters,
    suppliers: catalogue.suppliers.filter(({ id }) => checked.has(id)).map(({ id }) => id),
  })
}

export function withoutSupplier(filters: CatalogueFilters, supplier: SupplierId): CatalogueFilters {
  return fromFirstPage({ ...filters, suppliers: filters.suppliers.filter((id) => id !== supplier) })
}

/** "Clear suppliers" of the chips and of the filter form: each supplier goes. */
export function withoutSuppliers(filters: CatalogueFilters): CatalogueFilters {
  return fromFirstPage({ ...filters, suppliers: [] })
}

/**
 * "Clear all filters" of an empty result: the category goes back to All
 * and each supplier goes. The sort order stays.
 */
export function withoutFilters(filters: CatalogueFilters): CatalogueFilters {
  return fromFirstPage({
    ...filters,
    category: defaultCatalogueFilters.category,
    suppliers: [],
  })
}

export function withSort(filters: CatalogueFilters, sort: SortOrder): CatalogueFilters {
  return fromFirstPage({ ...filters, sort })
}

/** One press of Load More: up to one more page, ending at the result count. */
export function withNextPage(filters: CatalogueFilters, catalogue: Catalogue): CatalogueFilters {
  return { ...filters, shown: getNextShownCount(filters.shown, countGames(catalogue, filters)) }
}
