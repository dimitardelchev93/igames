import { catalogueAddressParameters } from '@/config/catalogueAddress'
import type { Catalogue, CatalogueFilters, GameId } from '@/features/games/types/catalogue'

import {
  type CatalogueQuery,
  parseCatalogueFilters,
  readSingleQueryValue,
  writeCatalogueFilters,
} from './catalogueFilters'
import { isGameId } from './catalogueIds'

/**
 * The whole state of the Games page that the address holds: the catalogue
 * filters and the game of the open details dialog.
 */
export type CatalogueAddressState = Readonly<{
  filters: CatalogueFilters
  /** The game of the open details dialog, or null when no dialog is open. */
  openGameId: GameId | null
}>

/**
 * How a change of state enters the browser history: a new entry that Back
 * undoes, or a replacement of the current entry.
 */
export type HistoryEntry = 'push' | 'replace'

/**
 * Reads the state of the Games page from a query. An unknown or broken value
 * gives the default of its part, never an error: an unknown game ID gives a
 * closed dialog.
 */
export function parseCatalogueAddressState(
  query: CatalogueQuery,
  catalogue: Catalogue,
): CatalogueAddressState {
  const game = readSingleQueryValue(query, 'game')
  return {
    filters: parseCatalogueFilters(query, catalogue),
    openGameId: isGameId(catalogue, game) ? game : null,
  }
}

/**
 * The query of a state, with its `?`, or an empty text for the default
 * state. Each parameter of the current query that is not a catalogue
 * parameter stays, in its place, before the catalogue part.
 */
export function writeCatalogueAddressSearch(
  state: CatalogueAddressState,
  catalogue: Catalogue,
  currentSearch: string,
): string {
  const otherParameters = new URLSearchParams(currentSearch)
  for (const name of catalogueAddressParameters) otherParameters.delete(name)

  const parts = [
    otherParameters.toString(),
    writeCatalogueFilters(state.filters, catalogue),
    isGameId(catalogue, state.openGameId) ? `game=${state.openGameId}` : '',
  ].filter((part) => part !== '')

  return parts.length === 0 ? '' : `?${parts.join('&')}`
}

function sameSuppliers(first: readonly string[], second: readonly string[]): boolean {
  return first.length === second.length && first.every((id, index) => id === second[index])
}

/**
 * A change of the category, the suppliers or the sort order adds a history
 * entry, so Back undoes it. Load More and the details dialog replace the
 * current entry, so Back does not step through each press or each game.
 */
export function historyEntryFor(
  previous: CatalogueAddressState,
  next: CatalogueAddressState,
): HistoryEntry {
  const { filters: before } = previous
  const { filters: after } = next
  const filtersChanged =
    before.category !== after.category ||
    before.sort !== after.sort ||
    !sameSuppliers(before.suppliers, after.suppliers)
  return filtersChanged ? 'push' : 'replace'
}
