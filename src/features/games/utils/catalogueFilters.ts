import type { Catalogue, CatalogueFilters } from '@/features/games/types/catalogue'

import { isCategoryId, isSortOrder, isSupplierId } from './catalogueIds'
import { CATALOGUE_PAGE_SIZE, countGames, holdShownCount } from './catalogueResults'

export const defaultCatalogueFilters: CatalogueFilters = {
  category: 'all',
  suppliers: [],
  sort: 'recommended',
  shown: CATALOGUE_PAGE_SIZE,
}

/**
 * A query as `URLSearchParams` gives it in the browser, or as the
 * `searchParams` of a page give it on the server.
 */
export type CatalogueQuery =
  Pick<URLSearchParams, 'getAll'> | Readonly<Record<string, string | readonly string[] | undefined>>

/**
 * The one value of a query parameter, or undefined when the parameter is
 * missing, empty or repeated.
 */
export function readSingleQueryValue(query: CatalogueQuery, name: string): string | undefined {
  const values =
    'getAll' in query && typeof query.getAll === 'function'
      ? query.getAll(name)
      : [
          (query as Readonly<Record<string, string | readonly string[] | undefined>>)[name] ?? [],
        ].flat()
  return values.length === 1 && values[0] !== '' ? values[0] : undefined
}

function orderSuppliers(catalogue: Catalogue, ids: readonly string[]): readonly string[] {
  return catalogue.suppliers.filter((supplier) => ids.includes(supplier.id)).map(({ id }) => id)
}

/**
 * Reads the catalogue part of a query: `category`, `suppliers`, `sort` and
 * `shown`. Each other parameter is ignored, so the page can keep its own
 * parameters beside these. An unknown, repeated, empty or broken value gives
 * the default of that part and never an error. `suppliers` is one value with
 * IDs separated by a comma, written raw or encoded; an unknown or repeated ID
 * in it is dropped. `shown` is held from one page up to the result count.
 */
export function parseCatalogueFilters(
  query: CatalogueQuery,
  catalogue: Catalogue,
): CatalogueFilters {
  const category = readSingleQueryValue(query, 'category')
  const suppliers = readSingleQueryValue(query, 'suppliers')
  const sort = readSingleQueryValue(query, 'sort')
  const shown = readSingleQueryValue(query, 'shown')

  const filters = {
    category: isCategoryId(catalogue, category) ? category : defaultCatalogueFilters.category,
    suppliers: orderSuppliers(
      catalogue,
      (suppliers?.split(',') ?? []).filter((id) => isSupplierId(catalogue, id)),
    ),
    sort: isSortOrder(sort) ? sort : defaultCatalogueFilters.sort,
  }
  const total = countGames(catalogue, filters)

  return {
    ...filters,
    shown:
      shown !== undefined && /^\d{1,4}$/.test(shown)
        ? holdShownCount(Number(shown), total)
        : defaultCatalogueFilters.shown,
  }
}

/**
 * Writes only the catalogue part of a query, with no leading `?`, so the page
 * can join it with its own parameters. The parameters come in a fixed order,
 * the supplier IDs in the order of the supplier list with raw commas, and a
 * default part is left out, so one state gives one text and the default state
 * gives an empty text.
 */
export function writeCatalogueFilters(filters: CatalogueFilters, catalogue: Catalogue): string {
  const parts: string[] = []
  const category = isCategoryId(catalogue, filters.category) ? filters.category : undefined
  const suppliers = orderSuppliers(catalogue, filters.suppliers)

  if (category && category !== defaultCatalogueFilters.category) parts.push(`category=${category}`)
  if (suppliers.length > 0) parts.push(`suppliers=${suppliers.join(',')}`)
  if (filters.sort !== defaultCatalogueFilters.sort) parts.push(`sort=${filters.sort}`)

  const total = countGames(catalogue, {
    category: category ?? defaultCatalogueFilters.category,
    suppliers,
  })
  const shown = holdShownCount(filters.shown, total)
  if (shown !== defaultCatalogueFilters.shown) parts.push(`shown=${shown}`)

  return parts.join('&')
}
