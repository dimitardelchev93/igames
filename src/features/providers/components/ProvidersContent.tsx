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
  controls: Readonly<{ previous: string; next: string }>
  /** The id of the h2, which names the providers region. */
  headingId?: string
}>

/**
 * The providers panel: the star, the eyebrow and the heading, then one rail
 * of provider tiles with a fade over its end. The rail scrolls inside the
 * panel, and a mouse can drag it. A fine pointer also gets step controls,
 * which show only while the mouse is over the rail.
 */
export function ProvidersContent({
  eyebrow,
  heading,
  providers,
  controls,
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
        fade="end"
        controls={controls}
        controlsReveal="hover"
        mouseDrag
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
