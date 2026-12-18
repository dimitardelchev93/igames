import type { StaticImageData } from 'next/image'

import ageLimitMark from '@/features/footer/marks/age-limit-18.png'
import gcbMark from '@/features/footer/marks/gcb.jpg'

import { requirePlainHttpsAddress } from '@/utils/httpsAddress'

import type { ContentEntry } from '../contentEntry'

export const footerLinkKeys = [
  'rewards',
  'games',
  'banking',
  'profile',
  'faq',
  'responsibleGaming',
  'terms',
  'customerSupport',
] as const

export type FooterLinkKey = (typeof footerLinkKeys)[number]

export type FooterLinkGroupKey = 'casino' | 'support'

export type FooterMarkId = 'gcb' | 'ageLimit' | 'peluuri'

/**
 * A mark below the footer intro: outlined text, or an image with its display
 * size in px. `label` is the visible text of the mark, or the text of its
 * image, and starts the accessible name of its link.
 */
export type FooterMark = Readonly<{ id: FooterMarkId; label: string }> &
  (
    | Readonly<{ kind: 'text' }>
    | Readonly<{ kind: 'image'; image: StaticImageData; width: number; height: number }>
  )

/**
 * Where a mark leads: another site, which opens in a new tab, or the page of
 * a footer link in the language of the page, in the same tab.
 */
export type FooterMarkDestination =
  | Readonly<{ kind: 'external'; href: string }>
  | Readonly<{ kind: 'footerPage'; page: FooterLinkKey }>

/**
 * The link of a mark in one language. The accessible name of the link is the
 * label of the mark, then `description`. The description of another site
 * says that a new tab opens.
 */
export type FooterMarkLink = Readonly<{
  destination: FooterMarkDestination
  description: string
}>

function externalSite(address: string): FooterMarkDestination {
  return { kind: 'external', href: requirePlainHttpsAddress(address, 'A footer mark address') }
}

export type FooterShared = Readonly<{
  /** The link columns and their links, in order. Labels are interface text. */
  linkGroups: readonly Readonly<{ group: FooterLinkGroupKey; links: readonly FooterLinkKey[] }>[]
  /**
   * The marks below the intro, in the order of the reference. Each mark is a
   * link; the legal line states that the demo has no licence.
   */
  marks: readonly FooterMark[]
  copyrightHolder: string
  copyrightYear: number
}>

export type FooterText = Readonly<{
  intro: string
  /** The line above the copyright: an honest statement that this is a demo. */
  legal: string
  rightsReserved: string
  /** The link of each mark in this language. */
  markLinks: Readonly<Record<FooterMarkId, FooterMarkLink>>
}>

/**
 * The editorial content of the footer: the mock of a CMS entry. Names, the
 * brand and the order of the links are shared; the text has one value for
 * each language. The Finnish text is written for the demo and a native
 * speaker has not checked it.
 */
export const footerEntry: ContentEntry<FooterShared, FooterText> = {
  shared: {
    linkGroups: [
      { group: 'casino', links: ['rewards', 'games', 'banking', 'profile'] },
      { group: 'support', links: ['faq', 'responsibleGaming', 'terms', 'customerSupport'] },
    ],
    marks: [
      { id: 'gcb', kind: 'image', label: 'GCB', image: gcbMark, width: 48, height: 27.2 },
      { id: 'ageLimit', kind: 'image', label: '18+', image: ageLimitMark, width: 36, height: 36 },
      { id: 'peluuri', kind: 'text', label: 'Peluuri.fi' },
    ],
    copyrightHolder: 'Test',
    copyrightYear: 2026,
  },
  localized: {
    en: {
      intro: 'Every possibility starts with a first move. Play clearly and responsibly.',
      legal:
        'This demo has no gambling licence and takes no real money. Gambling is only available to players aged 18 and over. Play responsibly.',
      rightsReserved: 'All rights reserved',
      markLinks: {
        gcb: {
          destination: externalSite('https://www.cga.cw/'),
          description: "the regulator's homepage, Curaçao (opens in a new tab)",
        },
        ageLimit: {
          destination: { kind: 'footerPage', page: 'responsibleGaming' },
          description: 'Responsible gaming',
        },
        peluuri: {
          destination: externalSite('https://www.peluuri.fi/en'),
          description: 'gambling help service (opens in a new tab)',
        },
      },
    },
    fi: {
      intro:
        'Jokainen mahdollisuus alkaa ensimmäisestä siirrosta. Pelaa selkeästi ja vastuullisesti.',
      legal:
        'Tällä esittelysivustolla ei ole rahapelilupaa, eikä se ota vastaan oikeaa rahaa. Rahapelit on tarkoitettu vain 18 vuotta täyttäneille. Pelaa vastuullisesti.',
      rightsReserved: 'Kaikki oikeudet pidätetään',
      markLinks: {
        gcb: {
          destination: externalSite('https://www.cga.cw/'),
          description: 'sääntelijän kotisivu, Curaçao (avautuu uuteen välilehteen)',
        },
        ageLimit: {
          destination: { kind: 'footerPage', page: 'responsibleGaming' },
          description: 'Vastuullinen pelaaminen',
        },
        peluuri: {
          destination: externalSite('https://www.peluuri.fi/'),
          description: 'rahapelihaittojen apupalvelu (avautuu uuteen välilehteen)',
        },
      },
    },
  },
}
