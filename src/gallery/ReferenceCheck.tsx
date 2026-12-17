import { Button } from '@/components/ui/Button'
import { IconButton } from '@/components/ui/IconButton'

import { DotsDemo } from './DotsDemo'
import { GalleryIcon } from './GalleryIcon'
import styles from './ReferenceCheck.module.scss'

/**
 * Each component as the reference draws it, on the colour that the reference
 * shows behind it, so a capture at 1× compares with the reference crop.
 */
export function ReferenceCheck() {
  return (
    <section aria-labelledby="reference-check-title" className={styles.check}>
      <h2 id="reference-check-title" className={styles.title}>
        Reference check
      </h2>
      <p className={styles.summary}>
        Each use that the 1600 px reference shows, on its reference background.
      </p>
      <ul className={styles.list}>
        <li className={styles.headerRow} data-reference-specimen="deposit">
          <Button variant="primary">Deposit</Button>
        </li>
        <li className={styles.headerRow} data-reference-specimen="header-action">
          <IconButton variant="quiet" label="Rewards, 2 new" badge={2}>
            <GalleryIcon name="gift" />
          </IconButton>
        </li>
        <li className={styles.articleCard} data-reference-specimen="read-more">
          <Button variant="primary">Read More</Button>
        </li>
        <li className={styles.gridPanel} data-reference-specimen="load-more">
          <Button variant="secondary">Load More</Button>
        </li>
        <li className={styles.categoryStrip} data-reference-specimen="rail-control">
          <IconButton variant="rail" label="Scroll categories right">
            <GalleryIcon name="chevronRight" />
          </IconButton>
        </li>
        <li className={styles.promotionRail} data-reference-specimen="promotion-dots">
          <DotsDemo label="Promotion slides" tone="subtle" />
        </li>
        <li className={styles.articleBand} data-reference-specimen="article-dots">
          <DotsDemo label="Article slides" tone="muted" />
        </li>
      </ul>
    </section>
  )
}
