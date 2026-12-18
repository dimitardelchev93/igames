import type { FooterLinkGroupKey } from '@/content/entries/footer'
import type { Dictionary } from '@/i18n/dictionary'

/**
 * The dictionary key of the heading of each link group. The groups and
 * their links come from the footer content.
 */
export const footerGroupHeadings: Readonly<Record<FooterLinkGroupKey, keyof Dictionary['footer']>> =
  {
    casino: 'casinoHeading',
    support: 'supportHeading',
  }
