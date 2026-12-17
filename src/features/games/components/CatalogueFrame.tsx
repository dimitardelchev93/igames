import type { ReactNode } from 'react'

import { hasSlotContent } from '@/components/layout/hasSlotContent'
import { type CatalogueSlotName, layoutSlotAttribute } from '@/config/layoutSlots'

import styles from './CatalogueFrame.module.scss'

type CatalogueFrameProps = Readonly<{
  /** The h1 with `catalogueHeadingId` and the result count. */
  heading?: ReactNode
  /**
   * The filter form. From the `filters-sidebar` breakpoint it is a column
   * beside the results. Below it the slot takes no column and no space: the
   * catalogue shows the same form in a dialog, in the top layer.
   */
  sidebar?: ReactNode
  /** The Filters and Sort buttons and the filter chips, above the results. */
  toolbar?: ReactNode
  /** The game grid. This slot is the `game-grid` query container. */
  results?: ReactNode
  loadMore?: ReactNode
}>

type SlotProps = Readonly<{
  name: CatalogueSlotName
  className: string | undefined
  content: ReactNode
}>

function CatalogueSlot({ name, className, content }: SlotProps) {
  if (!hasSlotContent(content)) {
    return null
  }
  return (
    <div className={className} {...{ [layoutSlotAttribute]: name }}>
      {content}
    </div>
  )
}

/**
 * The layout of the catalogue region: the heading, then the body with the
 * sidebar column and the results column. A container query chooses the
 * columns, so the server markup is the same at each width and nothing moves
 * at hydration.
 */
export function CatalogueFrame({
  heading,
  sidebar,
  toolbar,
  results,
  loadMore,
}: CatalogueFrameProps) {
  return (
    <div className={styles.frame}>
      <CatalogueSlot name="heading" className={styles.heading} content={heading} />
      <div className={styles.body}>
        <CatalogueSlot name="sidebar" className={styles.sidebar} content={sidebar} />
        <CatalogueSlot name="toolbar" className={styles.toolbar} content={toolbar} />
        <CatalogueSlot name="results" className={styles.results} content={results} />
        <CatalogueSlot name="loadMore" className={styles.loadMore} content={loadMore} />
      </div>
    </div>
  )
}
