import type { StaticImageData } from 'next/image'

import type { SupplierId } from '@/features/games/types/catalogue'
import bigTimeGaming from '@/features/providers/logos/big-time-gaming.png'
import evolutionGaming from '@/features/providers/logos/evolution-gaming.png'
import habanero from '@/features/providers/logos/habanero.png'
import netent from '@/features/providers/logos/netent.png'
import nolimitCity from '@/features/providers/logos/nolimit-city.png'
import novomatic from '@/features/providers/logos/novomatic.png'
import oneGame from '@/features/providers/logos/one-game.png'
import playNGo from '@/features/providers/logos/play-n-go.png'
import playtech from '@/features/providers/logos/playtech.png'
import pragmaticPlay from '@/features/providers/logos/pragmatic-play.png'
import quickspin from '@/features/providers/logos/quickspin.png'
import redTiger from '@/features/providers/logos/red-tiger.png'
import relaxGaming from '@/features/providers/logos/relax-gaming.png'
import slotmill from '@/features/providers/logos/slotmill.png'
import spinomenal from '@/features/providers/logos/spinomenal.png'
import spribe from '@/features/providers/logos/spribe.png'
import threeOaksGaming from '@/features/providers/logos/3-oaks-gaming.png'
import tomHorn from '@/features/providers/logos/tom-horn.png'

import type { ContentEntry } from '../contentEntry'

/**
 * Where a provider tile leads. website: the provider's own site, which opens
 * in a new tab. catalogue-placeholder: no site is known, so the tile shows
 * this provider's games in the catalogue instead; replace it with a website
 * when one is known.
 */
export type ProviderLink =
  Readonly<{ kind: 'website'; address: string }> | Readonly<{ kind: 'catalogue-placeholder' }>

export type ProviderEntry = Readonly<{
  supplier: SupplierId
  /** The name of the provider; it does not change with the language. */
  name: string
  logo: StaticImageData
  link: ProviderLink
}>

export type ProvidersShared = Readonly<{
  /** The providers in the order of the reference. */
  providers: readonly ProviderEntry[]
}>

export type ProvidersText = Readonly<{
  eyebrow: string
  heading: string
}>

/**
 * The boundary check of a provider address: a CMS value becomes a link only
 * when it is an absolute https address. Anything else stops the build.
 */
function website(address: string): ProviderLink {
  const url = new URL(address)
  if (url.protocol !== 'https:' || url.username || url.password) {
    throw new Error(`A provider address must be a plain https address, got "${address}".`)
  }
  return { kind: 'website', address: url.href }
}

/**
 * The providers panel above the footer: the heading text in each language and
 * the 18 providers in the order of the reference. The logos are the original
 * 36 by 24 px artwork of the reference.
 */
export const providersEntry: ContentEntry<ProvidersShared, ProvidersText> = {
  shared: {
    providers: [
      {
        supplier: 'red-tiger',
        name: 'Red Tiger',
        logo: redTiger,
        link: website('https://redtiger.com/'),
      },
      { supplier: 'netent', name: 'NetEnt', logo: netent, link: website('https://netent.com/') },
      {
        supplier: 'evolution-gaming',
        name: 'Evolution Gaming',
        logo: evolutionGaming,
        link: website('https://www.evolution.com/'),
      },
      { supplier: 'spribe', name: 'Spribe', logo: spribe, link: website('https://spribe.co/') },
      {
        supplier: 'play-n-go',
        name: "Play'n Go",
        logo: playNGo,
        link: website('https://www.playngo.com/'),
      },
      {
        supplier: 'relax-gaming',
        name: 'Relax Gaming',
        logo: relaxGaming,
        link: website('https://www.relax-gaming.com/'),
      },
      {
        supplier: 'pragmatic-play',
        name: 'Pragmatic Play',
        logo: pragmaticPlay,
        link: website('https://www.pragmaticplay.com/'),
      },
      {
        supplier: 'quickspin',
        name: 'Quickspin',
        logo: quickspin,
        link: website('https://quickspin.com/'),
      },
      {
        supplier: 'habanero',
        name: 'Habanero',
        logo: habanero,
        link: website('https://habanerosystems.com/'),
      },
      {
        supplier: 'one-game',
        name: 'One Game',
        logo: oneGame,
        link: { kind: 'catalogue-placeholder' },
      },
      {
        supplier: 'playtech',
        name: 'Playtech',
        logo: playtech,
        link: website('https://www.playtech.com/'),
      },
      {
        supplier: 'nolimit-city',
        name: 'Nolimit City',
        logo: nolimitCity,
        link: website('https://nolimitcity.com/'),
      },
      {
        supplier: '3-oaks-gaming',
        name: '3 Oaks Gaming',
        logo: threeOaksGaming,
        link: website('https://3oaks.com/'),
      },
      {
        supplier: 'big-time-gaming',
        name: 'Big Time Gaming',
        logo: bigTimeGaming,
        link: website('https://www.bigtimegaming.com/'),
      },
      {
        supplier: 'slotmill',
        name: 'Slotmill',
        logo: slotmill,
        link: website('https://slotmill.com/'),
      },
      {
        supplier: 'spinomenal',
        name: 'Spinomenal',
        logo: spinomenal,
        link: website('https://spinomenal.com/'),
      },
      {
        supplier: 'novomatic',
        name: 'Novomatic',
        logo: novomatic,
        link: website('https://www.novomatic.com/'),
      },
      {
        supplier: 'tom-horn',
        name: 'Tom Horn',
        logo: tomHorn,
        link: website('https://www.tomhorngaming.com/'),
      },
    ],
  },
  localized: {
    en: { eyebrow: 'Test / The game makers', heading: 'Providers' },
    /** The soft hyphen lets the long compound break at its joint in a narrow panel. */
    fi: { eyebrow: 'Testi / Pelien tekijät', heading: 'Pelin\u00adtarjoajat' },
  },
}
