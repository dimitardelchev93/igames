import type { ProviderEntry } from '@/content/entries/providers'

import styles from './ProvidersPanel.module.scss'

export type ProviderTileProps = Readonly<{
  provider: ProviderEntry
  /** The address of the tile: the provider's website, or a catalogue address. */
  href: string
  /** True when the address is another site, which opens in a new tab. */
  external: boolean
  /** The accessible name of the link. */
  name: string
}>

/**
 * One provider: a link whose only content is the logo. The link's name is
 * the provider name, and for another site it also says that a new tab opens.
 */
export function ProviderTile({ provider, href, external, name }: ProviderTileProps) {
  return (
    <a
      className={styles.tile}
      href={href}
      aria-label={name}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={styles.logo}
        src={provider.logo.src}
        width={provider.logo.width}
        height={provider.logo.height}
        alt=""
      />
    </a>
  )
}
