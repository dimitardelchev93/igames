import { Rail, RailItem } from '@/components/ui/Rail'
import { articleHeadingId } from '@/config/landmarks'
import type { ArticlePosition } from '@/content/entries/article'

import separator from '../art/article-separator-1829.webp'
import separatorDouble from '../art/article-separator-3658.webp'
import { ArticleCard } from './ArticleCard'
import styles from './ArticlePanel.module.scss'

export type ArticleContentProps = Readonly<{
  heading: string
  listLabel: string
  positions: readonly ArticlePosition[]
  readMore: string
  readLess: string
  /** The id of the h2. Leave it out on a page; a gallery with several panels gives each its own. */
  headingId?: string
}>

/**
 * The article region: the painted separator across the window, the h2 that
 * names the region (read, not shown, because each position has its own
 * title), and one rail with a card for each position.
 */
export function ArticleContent({
  heading,
  listLabel,
  positions,
  readMore,
  readLess,
  headingId = articleHeadingId,
}: ArticleContentProps) {
  return (
    <div className={styles.article}>
      <div className={styles.separator} aria-hidden="true">
        <div className={styles.separatorCrop} data-decoration="" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className={styles.separatorArt}
            src={separator.src}
            srcSet={`${separator.src} 1x, ${separatorDouble.src} 2x`}
            width={separator.width}
            height={separator.height}
            alt=""
            loading="lazy"
            decoding="async"
          />
        </div>
      </div>
      <h2 id={headingId} className={styles.heading}>
        {heading}
      </h2>
      <div className={styles.column}>
        <Rail label={listLabel} className={styles.rail}>
          {positions.map((position, index) => (
            <RailItem key={position.title} className={styles.item}>
              <ArticleCard
                position={position}
                titleId={`${headingId}-${index + 1}`}
                readMore={readMore}
                readLess={readLess}
              />
            </RailItem>
          ))}
        </Rail>
      </div>
    </div>
  )
}
