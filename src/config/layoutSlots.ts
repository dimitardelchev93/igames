/**
 * The markup attribute that names each layout slot of the page frame, so a
 * test can find a region and measure it.
 */
export const layoutSlotAttribute = 'data-layout-slot'

/**
 * The regions of the Games page, from the top of the page down.
 */
export const pageRegionNames = [
  'header',
  'promotions',
  'categories',
  'catalogue',
  'article',
  'providers',
  'footer',
] as const

/**
 * The slots of the catalogue frame, in reading order.
 */
export const catalogueSlotNames = ['heading', 'sidebar', 'toolbar', 'results', 'loadMore'] as const

export type PageRegionName = (typeof pageRegionNames)[number]
export type CatalogueSlotName = (typeof catalogueSlotNames)[number]
