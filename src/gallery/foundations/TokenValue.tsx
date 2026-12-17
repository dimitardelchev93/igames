'use client'

import { useSyncExternalStore } from 'react'

function subscribeToNothing() {
  return () => {}
}

/**
 * The computed value of one root token, read in the browser. The server
 * renders an empty value, and the browser fills it in after hydration.
 */
export function TokenValue({ token }: { token: string }) {
  const value = useSyncExternalStore(
    subscribeToNothing,
    () => getComputedStyle(document.documentElement).getPropertyValue(token).trim(),
    () => '',
  )
  return <code>{value}</code>
}
