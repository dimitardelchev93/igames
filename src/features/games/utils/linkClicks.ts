import type { MouseEvent } from 'react'

/**
 * Whether a click on a link is a plain primary click that the page may handle
 * itself. A click with a modifier key or another button keeps the browser
 * behaviour, such as a new tab.
 */
export function isPlainPrimaryClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    event.button === 0 &&
    !event.defaultPrevented &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  )
}
