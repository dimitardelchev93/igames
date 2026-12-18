import { Rail, RailItem } from '@/components/ui/Rail'

import type { PromotionPanelItem } from '../utils/promotionPanels'
import { PromotionPanel } from './PromotionPanel'
import styles from './PromotionsRail.module.scss'

export type PromotionsContentProps = Readonly<{
  /** The accessible name of the list of panels. */
  label: string
  panels: readonly PromotionPanelItem[]
  controls: Readonly<{ previous: string; next: string }>
}>

/**
 * The promotion rail: the violet glow of the band, then one rail of panels
 * from the content column to the right edge of the window, so the next panel
 * shows in part. A fine pointer also gets step controls.
 */
export function PromotionsContent({ label, panels, controls }: PromotionsContentProps) {
  return (
    <div className={styles.band}>
      <Rail label={label} controls={controls} className={styles.rail}>
        {panels.map(({ id, panel }) => (
          <RailItem key={id} className={styles.item}>
            <PromotionPanel {...panel} />
          </RailItem>
        ))}
      </Rail>
    </div>
  )
}
