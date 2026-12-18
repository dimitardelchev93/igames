import type { StaticImageData } from 'next/image'

import ageLimitMark from '@/features/footer/marks/age-limit-18.png'
import gcbMark from '@/features/footer/marks/gcb.jpg'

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

/**
 * A mark below the footer intro: outlined text, or an image with its display
 * size in px. `name` is the one accessible name of the mark. A mark is never
 * a link.
 */
export type FooterMark =
  | Readonly<{ kind: 'text'; name: string }>
  | Readonly<{ kind: 'image'; name: string; image: StaticImageData; width: number; height: number }>

export type FooterShared = Readonly<{
  /** The link columns and their links, in order. Labels are interface text. */
  linkGroups: readonly Readonly<{ group: FooterLinkGroupKey; links: readonly FooterLinkKey[] }>[]
  /**
   * The marks below the intro, in the order of the reference. They are not
   * links, and the legal line states that the demo has no licence.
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
      { kind: 'image', name: 'GCB', image: gcbMark, width: 48, height: 27.2 },
      { kind: 'image', name: '18+', image: ageLimitMark, width: 36, height: 36 },
      { kind: 'text', name: 'Peluuri.fi' },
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
    },
    fi: {
      intro:
        'Jokainen mahdollisuus alkaa ensimmäisestä siirrosta. Pelaa selkeästi ja vastuullisesti.',
      legal:
        'Tällä esittelysivustolla ei ole rahapelilupaa, eikä se ota vastaan oikeaa rahaa. Rahapelit on tarkoitettu vain 18 vuotta täyttäneille. Pelaa vastuullisesti.',
      rightsReserved: 'Kaikki oikeudet pidätetään',
    },
  },
}
