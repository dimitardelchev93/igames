import type { ConsoleMessage } from '@playwright/test'

export type ConsoleEntry = Readonly<{ type: string; text: string; locationUrl: string }>

/**
 * The parts of a console message that the page tests judge. The event
 * listener only records them, so it cannot throw while the page loads.
 */
export function readConsoleEntry(message: ConsoleMessage): ConsoleEntry {
  return { type: message.type(), text: message.text(), locationUrl: message.location().url }
}

function isOwnStatusMessage(
  { type, text, locationUrl }: ConsoleEntry,
  { path, status }: Readonly<{ path: string; status: number }>,
): boolean {
  const isFromRoute =
    locationUrl === '' || (URL.canParse(locationUrl) && new URL(locationUrl).pathname === path)
  return type === 'error' && text.includes(`status of ${status}`) && isFromRoute
}

/**
 * The console errors that fail a page test. A route with an error status may
 * log one error for its own document response: its text names that status,
 * and its location is the route or empty (WebKit gives none). Each other
 * console error is unexpected.
 */
export function findUnexpectedConsoleErrors(
  entries: readonly ConsoleEntry[],
  route: Readonly<{ path: string; status: number }>,
): string[] {
  const ownStatusIndex =
    route.status >= 400 ? entries.findIndex((entry) => isOwnStatusMessage(entry, route)) : -1
  return entries
    .filter((entry, index) => entry.type === 'error' && index !== ownStatusIndex)
    .map((entry) => entry.text)
}
