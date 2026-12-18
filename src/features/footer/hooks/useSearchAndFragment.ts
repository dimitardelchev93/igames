'use client'

import { useSearchParams } from 'next/navigation'
import { useEffect, useSyncExternalStore } from 'react'

const searchListeners = new Set<() => void>()

function subscribeToAddress(onChange: () => void): () => void {
  searchListeners.add(onChange)
  window.addEventListener('hashchange', onChange)
  window.addEventListener('popstate', onChange)
  return () => {
    searchListeners.delete(onChange)
    window.removeEventListener('hashchange', onChange)
    window.removeEventListener('popstate', onChange)
  }
}

function readSearchAndFragment(): string {
  return `${window.location.search}${window.location.hash}`
}

/**
 * The query string and the fragment of the current address, each with its
 * `?` or `#`, or an empty string. On the server and during hydration it is
 * `serverSearch`, the query string that the server rendered, because a
 * server never sees the fragment. After hydration React renders again with
 * the browser address only where it differs, so an element that uses it
 * keeps its node and changes only its value. A change of the fragment comes
 * through its events; a change of the query string that the router or a
 * `pushState` makes comes from `useSearchChangeSignal`.
 */
export function useSearchAndFragment(serverSearch: string): string {
  return useSyncExternalStore(subscribeToAddress, readSearchAndFragment, () => serverSearch)
}

/**
 * Tells each `useSearchAndFragment` when the router changes the query
 * string. It reads `useSearchParams`, so on a prerendered page its component
 * must sit in a Suspense boundary of its own, with no fallback, apart from
 * the elements that show the address.
 */
export function useSearchChangeSignal(): void {
  const searchParams = useSearchParams()
  useEffect(() => {
    for (const onChange of searchListeners) onChange()
  }, [searchParams])
}
