import { Rail, RailItem } from '@/components/ui/Rail'
import { articleHeadingId } from '@/config/landmarks'
import type { ArticlePosition } from '@/content/entries/article'
import { numberedLabels } from '@/utils/numberedLabels'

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
  /** The name of the group of dots, and the template of a dot name with `{index}` and `{count}`. */
  slides: Readonly<{ label: string; slideLabel: string }>
  /** The id of the h2. Leave it out on a page; a gallery with several panels gives each its own. */
  headingId?: string
}>

/**
 * The article region: the painted separator across the window, the h2 that
 * names the region (read, not shown, because each position has its own
 * title), and one rail with a card for each position and a dot for each
 * card. Each card snaps to the start of the column. A mouse drags the cards
 * from each point of a card, also from its text.
 */
export function ArticleContent({
  heading,
  listLabel,
  positions,
  readMore,
  readLess,
  slides,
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
        <Rail
          label={listLabel}
          snap="start"
          mouseDrag
          dragMomentum
          pagination={{
            label: slides.label,
            slideLabels: numberedLabels(slides.slideLabel, positions.length),
            tone: 'muted',
            className: styles.dots,
          }}
          className={styles.rail}
        >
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
