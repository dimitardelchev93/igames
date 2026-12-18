import type { ReactNode } from 'react'

import { decorationAttribute } from '@/config/layoutAttributes'
import { mainContentId } from '@/config/landmarks'
import { joinClassNames } from '@/utils/classNames'

import styles from './PageFrame.module.scss'
import { hasSlotContent, slotAttribute } from './slots'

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
  /**
   * With `centerContent`: content that comes below the centred content and
   * never moves it, such as a part that the browser shows after a check.
   * Main then has three rows: an empty one, the centred content, and this
   * slot at the top of the last row. The centred content is one element.
   */
  centerSlot?: ReactNode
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
  centerSlot,
  children,
}: PageFrameProps) {
  const hasCenterSlot = centerContent && centerSlot !== undefined
  const hasFooterArea = [footerLead, footer, footerBackdrop].some(hasSlotContent)

  return (
    <div className={styles.page}>
      <header {...slotAttribute('header')}>{header}</header>
      <main
        id={mainContentId}
        className={joinClassNames(
          styles.main,
          centerContent && styles.centered,
          hasCenterSlot && styles.withCenterSlot,
        )}
        tabIndex={-1}
      >
        {children}
        {hasCenterSlot && <div className={styles.centerSlot}>{centerSlot}</div>}
      </main>
      <footer className={hasFooterArea ? styles.footerArea : undefined}>
        {footerLead}
        {hasSlotContent(footer) && (
          <div className={styles.footerContent} {...slotAttribute('footer')}>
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
