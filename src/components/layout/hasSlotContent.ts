import type { ReactNode } from 'react'

/**
 * Whether a slot of the page frame has something to render. An empty slot
 * renders no element, so it leaves no gap and reserves no height.
 */
export function hasSlotContent(content: ReactNode): boolean {
  return content !== undefined && content !== null && typeof content !== 'boolean' && content !== ''
}
