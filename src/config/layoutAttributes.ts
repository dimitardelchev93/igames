/**
 * The markup attribute of a decorative layer that is designed to be wider
 * than the window, such as the shape behind the footer. The layer itself
 * stays inside the window and crops its picture; the width sweep accepts the
 * crop and the content inside such a layer.
 */
export const decorationAttribute = 'data-decoration'

/**
 * The markup attribute of a part that is designed to scroll sideways, such as
 * a rail. The width sweep accepts content that leaves the window only inside
 * an element with this attribute, and only when that element scrolls.
 */
export const scrollerAttribute = 'data-scroller'
