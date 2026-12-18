import type { ReactNode } from 'react'

import { PageFrame } from '@/components/layout/PageFrame'
import { hasSlotContent, slotAttribute } from '@/components/layout/slots'
import { articleHeadingId, catalogueHeadingId, providersHeadingId } from '@/config/landmarks'
import { decorationAttribute } from '@/config/layoutAttributes'

import styles from './GamesPageShell.module.scss'

/**
 * A region with no visible heading. The section that fills it gives the
 * accessible name of its landmark.
 */
type LabelledRegion = Readonly<{ label: string; content: ReactNode }>

type GamesPageShellProps = Readonly<{
  header?: ReactNode
  promotions?: LabelledRegion
  categories?: LabelledRegion
  /** The catalogue frame. Its heading slot holds the h1 with `catalogueHeadingId`. */
  catalogue?: ReactNode
  /** The article. Its h2 has `articleHeadingId`. */
  article?: ReactNode
  /** The providers panel. Its h2 has `providersHeadingId`. */
  providers?: ReactNode
  footer?: ReactNode
  footerBackdrop?: ReactNode
  /**
   * A decorative picture behind the content of main, placed from the top of
   * the page. The shell hides it from assistive technology and crops it at
   * the window edges.
   */
  background?: ReactNode
  children?: ReactNode
}>

function hasRegionContent(region: LabelledRegion | undefined): region is LabelledRegion {
  return region !== undefined && hasSlotContent(region.content)
}

/**
 * The Games page: the page frame with one slot for each region, from the
 * header down to the footer. An empty slot renders nothing.
 */
export function GamesPageShell({
  header,
  promotions,
  categories,
  catalogue,
  article,
  providers,
  footer,
  footerBackdrop,
  background,
  children,
}: GamesPageShellProps) {
  const providersRegion = hasSlotContent(providers) ? (
    <section
      aria-labelledby={providersHeadingId}
      className={styles.providers}
      {...slotAttribute('providers')}
    >
      {providers}
    </section>
  ) : undefined

  return (
    <PageFrame
      header={header}
      footerLead={providersRegion}
      footer={footer}
      footerBackdrop={footerBackdrop}
    >
      {hasRegionContent(promotions) && (
        <section
          aria-label={promotions.label}
          className={styles.promotions}
          {...slotAttribute('promotions')}
        >
          {promotions.content}
        </section>
      )}
      {hasRegionContent(categories) && (
        <nav
          aria-label={categories.label}
          className={styles.categories}
          {...slotAttribute('categories')}
        >
          {categories.content}
        </nav>
      )}
      {hasSlotContent(catalogue) && (
        <section
          aria-labelledby={catalogueHeadingId}
          className={styles.catalogue}
          {...slotAttribute('catalogue')}
        >
          {catalogue}
        </section>
      )}
      {hasSlotContent(article) && (
        <section
          aria-labelledby={articleHeadingId}
          className={styles.article}
          {...slotAttribute('article')}
        >
          {article}
        </section>
      )}
      {children}
      {hasSlotContent(background) && (
        <div className={styles.background} aria-hidden="true" {...{ [decorationAttribute]: '' }}>
          {background}
        </div>
      )}
    </PageFrame>
  )
}
