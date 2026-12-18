/**
 * The level of the footer column headings. On a page they are level 2,
 * below the page heading; the gallery places them deeper.
 */
export type FooterHeadingLevel = 2 | 3 | 4 | 5 | 6

/**
 * The name of a navigation region. With no suffix the heading names it; a
 * page that shows several copies (the gallery) adds a suffix, so each region
 * name stays unique.
 */
export function regionNameProps(headingId: string, heading: string, regionSuffix?: string) {
  return regionSuffix
    ? { 'aria-label': `${heading} (${regionSuffix})` }
    : { 'aria-labelledby': headingId }
}
