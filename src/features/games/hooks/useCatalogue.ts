'use client'

import type { Route } from 'next'
import { createContext, useContext } from 'react'

import type {
  Catalogue,
  CatalogueFilters,
  CatalogueResults,
  Game,
  GameId,
} from '@/features/games/types/catalogue'
import type { Dictionary } from '@/i18n/dictionary'
import type { Language } from '@/i18n/languages'

export type CatalogueText = Dictionary['catalogue']

/**
 * How a change of the filters is announced to a screen reader: the new
 * result count after a filter change, or the loaded count after Load More.
 */
export type FilterChangeKind = 'filters' | 'next-page'

export type CatalogueContextValue = Readonly<{
  catalogue: Catalogue
  language: Language
  text: CatalogueText
  filters: CatalogueFilters
  /** The total and the visible games, from one filtered and ordered list. */
  results: CatalogueResults
  /** The game of the open details dialog. */
  openGame: Game | null
  filterFormOpen: boolean
  /** The latest polite announcement for the live region of the catalogue. */
  announcement: string
  changeFilters: (
    change: (filters: CatalogueFilters) => CatalogueFilters,
    kind?: FilterChangeKind,
  ) => void
  openFilterForm: () => void
  closeFilterForm: () => void
  openGameDetails: (game: GameId) => void
  closeGameDetails: () => void
  /** The address of the Games page with a state, for a link that works with no script. */
  addressFor: (filters: CatalogueFilters, openGameId?: GameId | null) => Route
}>

export const CatalogueContext = createContext<CatalogueContextValue | null>(null)

/**
 * The shared state of the Games catalogue. The category strip and the
 * catalogue are in different regions of the page and read the same state.
 */
export function useCatalogue(): CatalogueContextValue {
  const value = useContext(CatalogueContext)
  if (!value) throw new Error('useCatalogue needs a CatalogueProvider above it.')
  return value
}
