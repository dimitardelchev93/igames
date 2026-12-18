import type { ReactNode } from 'react'

import { decorationAttribute } from '@/config/decorations'
import { mainContentId } from '@/config/landmarks'
import { layoutSlotAttribute } from '@/config/layoutSlots'

import { hasSlotContent } from './hasSlotContent'
import styles from './PageFrame.module.scss'

type PageFrameProps = Readonly<{
  header?: ReactNode
  /**
   * A part of the footer area above the footer content, such as the providers
   * panel of the Games page. The caller gives it its element and name.
   */
  footerLead?: ReactNode
  footer?: ReactNode
  /**
   * A decorative picture behind the footer area. It may be wider than the
   * window: the frame crops it at the window edges.
   */
  footerBackdrop?: ReactNode
  /** Centres the content of main in both directions, as on a simple page. */
  centerContent?: boolean
  children: ReactNode
}>

/**
 * The frame of each page: the banner, the main landmark with its page grid
 * and the content information landmark. A simple page passes its content as
 * children, which become column sections.
 */
export function PageFrame({
  header,
  footerLead,
  footer,
  footerBackdrop,
  centerContent = false,
  children,
}: PageFrameProps) {
  const hasFooterArea = [footerLead, footer, footerBackdrop].some(hasSlotContent)

  return (
    <div className={styles.page}>
      <header {...{ [layoutSlotAttribute]: 'header' }}>{header}</header>
      <main
        id={mainContentId}
        className={centerContent ? `${styles.main} ${styles.centered}` : styles.main}
        tabIndex={-1}
      >
        {children}
      </main>
      <footer className={hasFooterArea ? styles.footerArea : undefined}>
        {footerLead}
        {hasSlotContent(footer) && (
          <div className={styles.footerContent} {...{ [layoutSlotAttribute]: 'footer' }}>
            {footer}
          </div>
        )}
        {hasSlotContent(footerBackdrop) && (
          <div
            className={styles.footerBackdrop}
            aria-hidden="true"
            {...{ [decorationAttribute]: '' }}
          >
            {footerBackdrop}
          </div>
        )}
      </footer>
    </div>
  )
}
