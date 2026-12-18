import { Rail, RailItem } from '@/components/ui/Rail'
import { numberedLabels } from '@/utils/numberedLabels'

import type { PromotionPanelItem } from '../utils/promotionPanels'
import { PromotionPanel } from './PromotionPanel'
import styles from './PromotionsRail.module.scss'

export type PromotionsContentProps = Readonly<{
  /** The accessible name of the list of panels. */
  label: string
  panels: readonly PromotionPanelItem[]
  controls: Readonly<{ previous: string; next: string }>
  /** The name of the group of dots, and the template of a dot name with `{index}` and `{count}`. */
  slides: Readonly<{ label: string; slideLabel: string }>
}>

/**
 * The promotion rail: the violet glow of the band, then one rail of panels
 * from the content column to the right edge of the window, so the next panel
 * shows in part, and a dot for each panel below it. A mouse over the rail
 * also gets step controls, which move one panel at a time.
 */
export function PromotionsContent({ label, panels, controls, slides }: PromotionsContentProps) {
  return (
    <div className={styles.band}>
      <Rail
        label={label}
        controls={controls}
        controlsReveal="hover"
        pagination={{
          label: slides.label,
          slideLabels: numberedLabels(slides.slideLabel, panels.length),
          tone: 'subtle',
          className: styles.dots,
        }}
        className={styles.rail}
      >
        {panels.map(({ id, panel }) => (
          <RailItem key={id} className={styles.item}>
            <PromotionPanel {...panel} />
          </RailItem>
        ))}
      </Rail>
    </div>
  )
}
