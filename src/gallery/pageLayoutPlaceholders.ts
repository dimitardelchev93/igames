/**
 * The block sizes of the placeholders on the page layout demo, in CSS px.
 * Each is the height of its region in the 1600 px reference frame, less the
 * block padding that the frame gives the region, so the regions of the demo
 * land at their reference positions.
 */
export const placeholderBlockSizes = {
  header: 132.8,
  promotions: 229.29,
  categories: 39.19,
  catalogueHeading: 88.72,
  catalogueToolbar: 40,
  catalogueSidebar: 613.4,
  catalogueResults: 1068.13,
  catalogueLoadMore: 40,
  article: 533,
  providers: 220.6,
  footer: 397.02,
} as const

/**
 * The decorative shape behind the footer area in the reference, relative to
 * the top left corner of that area at 1600 px. It is wider than the window,
 * so the demo shows that the frame crops it.
 */
export const footerBackdropShape = { left: -200, top: -117.8, width: 2308, height: 874 } as const
