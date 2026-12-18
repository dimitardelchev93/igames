import type { ReactNode } from 'react'

import { scrollerAttribute } from '@/config/layoutAttributes'

import { galleryFrameWidths } from './utils/galleryContent'
import styles from './WidthFrames.module.scss'

/**
 * Shows the same content in containers of each gallery width. A frame wider
 * than the window sits in a declared scroller, so it scrolls sideways on its
 * own and the page does not. Each frame holds controls, so Tab reaches and
 * scrolls the content of a scroller. Each frame renders its own copy, so a
 * copy can tell itself apart, for example in the names of its landmarks.
 */
export function WidthFrames({
  label,
  renderFrame,
}: {
  label: string
  renderFrame: (frameWidth: number) => ReactNode
}) {
  return (
    <ul className={styles.frames}>
      {galleryFrameWidths.map((width) => (
        <li key={width} className={styles.item}>
          <p className={styles.caption}>{width} px container</p>
          <div
            {...{ [scrollerAttribute]: '' }}
            className={styles.scroller}
            role="region"
            aria-label={`${label} in a ${width} px container`}
          >
            <div className={styles.frame} style={{ inlineSize: width }} data-frame-width={width}>
              {renderFrame(width)}
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}
