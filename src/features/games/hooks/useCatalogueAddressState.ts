'use client'

import { useEffect, useRef, useState } from 'react'

import type { Catalogue } from '@/features/games/types/catalogue'
import {
  type CatalogueAddressState,
  historyEntryFor,
  parseCatalogueAddressState,
  writeCatalogueAddressSearch,
} from '@/features/games/utils/catalogueAddressState'

/**
 * The state of the Games page and its address, kept in step. The first state
 * comes from the server, so the first render in the browser matches the
 * server HTML. A change writes the address with the History API, as a new
 * entry or a replacement (`historyEntryFor`), and needs no server request.
 * Back and Forward read the address again. With `syncsAddress` false the
 * state stays in the component, for a specimen in the gallery, where several
 * catalogues share one address.
 */
export function useCatalogueAddressState(
  initialState: CatalogueAddressState,
  catalogue: Catalogue,
  syncsAddress = true,
): readonly [CatalogueAddressState, (next: CatalogueAddressState) => void] {
  const [state, setState] = useState(initialState)
  const currentState = useRef(initialState)

  useEffect(() => {
    if (!syncsAddress) return
    function readAddress() {
      const addressState = parseCatalogueAddressState(
        new URLSearchParams(window.location.search),
        catalogue,
      )
      currentState.current = addressState
      setState(addressState)
    }
    window.addEventListener('popstate', readAddress)
    return () => window.removeEventListener('popstate', readAddress)
  }, [catalogue, syncsAddress])

  function changeState(next: CatalogueAddressState) {
    if (syncsAddress) writeAddress(next)
    currentState.current = next
    setState(next)
  }

  function writeAddress(next: CatalogueAddressState) {
    const { pathname, search, hash } = window.location
    const address = `${pathname}${writeCatalogueAddressSearch(next, catalogue, search)}${hash}`
    if (historyEntryFor(currentState.current, next) === 'push') {
      window.history.pushState(null, '', address)
    } else {
      window.history.replaceState(null, '', address)
    }
  }

  return [state, changeState] as const
}
