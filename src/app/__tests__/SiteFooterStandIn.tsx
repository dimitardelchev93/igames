import type { SiteFooterProps } from '@/features/footer/components/SiteFooter'

/**
 * The footer in the route tests. The footer has its own tests; a route test
 * checks that the page places the footer, in the language of the page.
 */
export function SiteFooter({ language }: SiteFooterProps) {
  return <p>Site footer in {language}</p>
}
