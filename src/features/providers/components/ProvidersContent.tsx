import { Rail, RailItem } from '@/components/ui/Rail'
import { providersHeadingId } from '@/config/landmarks'
import type { ProviderEntry } from '@/content/entries/providers'

import type { ProviderLinkTarget } from '../utils/providerLinks'
import styles from './ProvidersPanel.module.scss'
import { ProvidersStar } from './ProvidersStar'
import { ProviderTile } from './ProviderTile'

export type ProvidersContentProps = Readonly<{
  eyebrow: string
  heading: string
  providers: readonly Readonly<{ provider: ProviderEntry; target: ProviderLinkTarget }>[]
  /** The id of the h2, which names the providers region. */
  headingId?: string
}>

/**
 * The providers panel: the star, the eyebrow and the heading, then one rail
 * of provider tiles. A fade shows at each edge only while a tile is beyond
 * that edge. The rail scrolls inside the panel and has no step controls: a
 * mouse can drag it, and a flick coasts on; touch, a wheel, a trackpad and
 * keyboard focus scroll it. The row moves by itself for at most five seconds
 * each time it comes on the screen.
 */
export function ProvidersContent({
  eyebrow,
  heading,
  providers,
  headingId = providersHeadingId,
}: ProvidersContentProps) {
  return (
    <div className={styles.panel}>
      <div className={styles.intro}>
        <ProvidersStar />
        <hgroup className={styles.titles}>
          <p className={styles.eyebrow}>{eyebrow}</p>
          <h2 id={headingId} className={styles.heading}>
            {heading}
          </h2>
        </hgroup>
      </div>
      <Rail
        labelledBy={headingId}
        fade="overflow"
        mouseDrag
        dragMomentum
        autoplay
        className={styles.rail}
      >
        {providers.map(({ provider, target }) => (
          <RailItem key={provider.supplier} className={styles.item}>
            <ProviderTile
              provider={provider}
              href={target.href}
              external={target.external}
              name={target.name}
            />
          </RailItem>
        ))}
      </Rail>
    </div>
  )
}
