import type { ReactNode } from 'react'

import {
  type CatalogueSlotName,
  layoutSlotAttribute,
  type PageRegionName,
} from '@/config/layoutSlots'

/**
 * Whether a slot of the page frame has something to render. An empty slot
 * renders no element, so it leaves no gap and reserves no height.
 */
export function hasSlotContent(content: ReactNode): boolean {
  return content !== undefined && content !== null && typeof content !== 'boolean' && content !== ''
}

/**
 * The markup attribute that names the element of one layout slot, for the
 * element to spread, so a test can find the region and measure it.
 */
export function slotAttribute(
  name: PageRegionName | CatalogueSlotName,
): Readonly<Record<typeof layoutSlotAttribute, PageRegionName | CatalogueSlotName>> {
  return { [layoutSlotAttribute]: name }
}
