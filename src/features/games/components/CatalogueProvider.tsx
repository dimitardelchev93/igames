'use client'

import type { Route } from 'next'
import { type ReactNode, useState } from 'react'

import { gamesPagePath } from '@/config/routes'
import {
  CatalogueContext,
  type CatalogueContextValue,
  type CatalogueText,
  type FilterChangeKind,
} from '@/features/games/hooks/useCatalogue'
import { useCatalogueAddressState } from '@/features/games/hooks/useCatalogueAddressState'
import type { Catalogue, CatalogueFilters, GameId } from '@/features/games/types/catalogue'
import {
  type CatalogueAddressState,
  writeCatalogueAddressSearch,
} from '@/features/games/utils/catalogueAddressState'
import { getCatalogueResults } from '@/features/games/utils/catalogueResults'
import { countedText, fillTemplate } from '@/features/games/utils/catalogueText'
import { localizedRoute } from '@/i18n/languageAddress'
import type { Language } from '@/i18n/languages'

type CatalogueProviderProps = Readonly<{
  catalogue: Catalogue
  language: Language
  text: CatalogueText
  /** The state that the server rendered: the default state, or the state of the address. */
  initialState: CatalogueAddressState
  /** False for a specimen in the gallery: the state stays out of the address. */
  syncsAddress?: boolean
  children: ReactNode
}>

/**
 * A live region reads a text again only when it changes. Two changes with
 * the same result count alternate a no-break space at the end, so each
 * change is announced one time.
 */
function distinctAnnouncement(message: string, previous: string): string {
  return previous === message ? `${message}\u00a0` : message
}

/**
 * Holds the state of the Games catalogue for the category strip and the
 * catalogue, which are in different regions of the page. The state lives in
 * the address; only one dialog is open at a time.
 */
export function CatalogueProvider({
  catalogue,
  language,
  text,
  initialState,
  syncsAddress = true,
  children,
}: CatalogueProviderProps) {
  const [state, changeState] = useCatalogueAddressState(initialState, catalogue, syncsAddress)
  const [filterFormOpen, setFilterFormOpen] = useState(false)
  const [announcement, setAnnouncement] = useState('')

  const results = getCatalogueResults(catalogue, state.filters)

  function changeFilters(
    change: (filters: CatalogueFilters) => CatalogueFilters,
    kind: FilterChangeKind = 'filters',
  ) {
    const filters = change(state.filters)
    const next = getCatalogueResults(catalogue, filters)
    const message =
      kind === 'next-page'
        ? fillTemplate(text.shownOfTotal, { shown: next.visible.length, total: next.total })
        : countedText(text.resultCount, next.total, language)
    changeState({ ...state, filters })
    setAnnouncement((previous) => distinctAnnouncement(message, previous))
  }

  function addressFor(filters: CatalogueFilters, openGameId: GameId | null = null): Route {
    return `${localizedRoute(gamesPagePath, language)}${writeCatalogueAddressSearch(
      { filters, openGameId },
      catalogue,
      '',
    )}` as Route
  }

  const value: CatalogueContextValue = {
    catalogue,
    language,
    text,
    filters: state.filters,
    results,
    openGame: catalogue.games.find(({ id }) => id === state.openGameId) ?? null,
    filterFormOpen,
    announcement,
    changeFilters,
    openFilterForm: () => {
      if (state.openGameId === null) setFilterFormOpen(true)
    },
    closeFilterForm: () => setFilterFormOpen(false),
    openGameDetails: (game) => {
      setFilterFormOpen(false)
      changeState({ ...state, openGameId: game })
    },
    closeGameDetails: () => changeState({ ...state, openGameId: null }),
    addressFor,
  }

  return <CatalogueContext value={value}>{children}</CatalogueContext>
}
