import type {
  Catalogue,
  CatalogueFilters,
  CatalogueResults,
} from '@/features/games/types/catalogue'

import { filterGames } from './gameFiltering'
import { sortGames } from './gameSorting'

export const CATALOGUE_PAGE_SIZE = 20

/**
 * The loaded count, held from one page up to the result count. A value
 * between two steps stays as it is.
 */
export function holdShownCount(shown: number, total: number): number {
  if (!Number.isFinite(shown)) return CATALOGUE_PAGE_SIZE
  return Math.max(CATALOGUE_PAGE_SIZE, Math.min(Math.trunc(shown), total))
}

export function getNextShownCount(shown: number, total: number): number {
  return Math.min(shown + CATALOGUE_PAGE_SIZE, total)
}

/**
 * The count that a state gives, for the button "Show N games" of the filter
 * form.
 */
export function countGames(
  catalogue: Catalogue,
  filters: Pick<CatalogueFilters, 'category' | 'suppliers'>,
): number {
  return filterGames(catalogue, filters).length
}

/**
 * The total and the visible part come from the same filtered, ordered list.
 */
export function getCatalogueResults(
  catalogue: Catalogue,
  filters: CatalogueFilters,
): CatalogueResults {
  const games = sortGames(filterGames(catalogue, filters), filters.sort)
  const total = games.length
  const visible = games.slice(0, holdShownCount(filters.shown, total))

  return {
    games,
    total,
    visible,
    hasMore: visible.length < total,
    nextShown: getNextShownCount(visible.length, total),
  }
}
