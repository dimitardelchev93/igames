import type { StaticImageData } from 'next/image'

import catalogueArt from '@/content/assets/promotions/promotion-catalogue-art-478.webp'
import catalogueArtDouble from '@/content/assets/promotions/promotion-catalogue-art-955.webp'
import dropsAndWinsArt from '@/content/assets/promotions/promotion-drops-and-wins-art-478.webp'
import dropsAndWinsArtDouble from '@/content/assets/promotions/promotion-drops-and-wins-art-955.webp'
import jackpotArt from '@/content/assets/promotions/promotion-jackpot-art-478.webp'
import jackpotArtDouble from '@/content/assets/promotions/promotion-jackpot-art-955.webp'
import pushPotsArt from '@/content/assets/promotions/promotion-push-pots-art-481.webp'
import pushPotsArtDouble from '@/content/assets/promotions/promotion-push-pots-art-962.webp'
import type { CategoryId, SupplierId } from '@/features/games/types/catalogue'

import type { ContentEntry } from '../contentEntry'

export const promotionIds = ['catalogue', 'jackpot', 'drops-and-wins', 'push-pots'] as const

export type PromotionId = (typeof promotionIds)[number]

/**
 * The art of a panel at one and two device pixels per CSS pixel.
 *
 * - layered: the art layers of a text panel (brush shapes and masked
 *   pictures), composed once over a transparent ground at the size of the
 *   panel's inner box. The text stands on the panel surface to its left.
 * - picture: one picture of a game, with its logo near the middle.
 *
 * A panel narrower than the reference panel shows the art at its full height
 * at the end side. `narrowPosition` is the CSS object position of that crop
 * when the default, the end side, hides a part that must stay readable.
 */
export type PromotionArt = Readonly<{
  kind: 'layered' | 'picture'
  standard: StaticImageData
  double: StaticImageData
  narrowPosition?: string
}>

/** The pages that tell more about one promotion. */
export const promotionDetailsPages = ['push-pots'] as const

export type PromotionDetailsPage = (typeof promotionDetailsPages)[number]

/**
 * Where a panel leads: a catalogue filter of the Games page, or the page
 * that tells more about the promotion.
 */
export type PromotionTarget =
  | Readonly<{ kind: 'category'; category: CategoryId }>
  | Readonly<{ kind: 'supplier'; supplier: SupplierId }>
  | Readonly<{ kind: 'details'; page: PromotionDetailsPage }>

/**
 * hero: the large title of the first panel. standard: the title of the
 * other panels.
 */
export type PromotionTitleSize = 'hero' | 'standard'

export type PromotionPanelShared =
  | Readonly<{
      id: PromotionId
      kind: 'text'
      art: PromotionArt
      titleSize: PromotionTitleSize
      /** A panel with no target has no arrow button. */
      target?: PromotionTarget
    }>
  | Readonly<{
      id: PromotionId
      kind: 'spotlight'
      art: PromotionArt
      titleSize: PromotionTitleSize
      /** The whole panel is one link to this target. */
      target: PromotionTarget
    }>

export type PromotionPanelText = Readonly<{
  /** The violet label above the title. */
  eyebrow?: string
  /** The title; the panel adds the violet full stop of the reference. */
  title?: string
  body?: string
  /** The accessible name of the arrow button. */
  actionName?: string
}>

/**
 * The text of a promotion page: the violet label, the level-one heading,
 * the paragraphs, the link back to the Games page and the description of
 * the page for search results and link previews.
 */
export type PromotionDetailsText = Readonly<{
  eyebrow: string
  heading: string
  paragraphs: readonly string[]
  backLink: string
  description: string
}>

export type PromotionsShared = Readonly<{
  /** The panels in the order of the reference. */
  panels: readonly PromotionPanelShared[]
}>

export type PromotionsText = Readonly<{
  /** The text of each panel, by panel id. */
  panelText: Readonly<Record<PromotionId, PromotionPanelText>>
  /** The text of each promotion page. */
  detailsText: Readonly<Record<PromotionDetailsPage, PromotionDetailsText>>
}>

/**
 * The promotion rail of the Games page: four panels in the order of the
 * reference. The first three are text panels with layered art, and their
 * text is the reference text. The fourth is the spotlight of one game: the
 * layout of the second panel over the game picture, and the whole panel is a
 * link to the page of that game. The game is not in the catalogue.
 */
export const promotionsEntry: ContentEntry<PromotionsShared, PromotionsText> = {
  shared: {
    panels: [
      {
        id: 'catalogue',
        kind: 'text',
        titleSize: 'hero',
        art: { kind: 'layered', standard: catalogueArt, double: catalogueArtDouble },
      },
      {
        id: 'jackpot',
        kind: 'text',
        titleSize: 'standard',
        art: {
          kind: 'layered',
          standard: jackpotArt,
          double: jackpotArtDouble,
          narrowPosition: 'calc(100% + var(--space-promotion-art-overhang)) center',
        },
        target: { kind: 'category', category: 'jackpots' },
      },
      {
        id: 'drops-and-wins',
        kind: 'text',
        titleSize: 'standard',
        art: { kind: 'layered', standard: dropsAndWinsArt, double: dropsAndWinsArtDouble },
        target: { kind: 'supplier', supplier: 'pragmatic-play' },
      },
      {
        id: 'push-pots',
        kind: 'spotlight',
        titleSize: 'standard',
        art: { kind: 'picture', standard: pushPotsArt, double: pushPotsArtDouble },
        target: { kind: 'details', page: 'push-pots' },
      },
    ],
  },
  localized: {
    en: {
      panelText: {
        catalogue: {
          eyebrow: 'Game catalogue',
          title: 'Casino',
          body: 'See available, pending, active and paid rewards clearly separated.',
        },
        jackpot: {
          eyebrow: 'Jackpot',
          title: 'Be ready for the drop',
          actionName: 'Show the jackpot games',
        },
        'drops-and-wins': {
          eyebrow: 'Drops & Wins',
          title: "There's more in every spin",
          actionName: 'Show the Pragmatic Play games',
        },
        'push-pots': { eyebrow: 'Game spotlight', title: '3 Rich Oinks' },
      },
      detailsText: {
        'push-pots': {
          eyebrow: 'Game spotlight',
          heading: '3 Rich Oinks: Push Pots',
          paragraphs: [
            'This game spotlight comes from the promotions on the Games page.',
            '3 Rich Oinks: Push Pots is not in the catalogue of this demo, so you cannot open or play it here.',
          ],
          backLink: 'Back to Games',
          description: 'A game spotlight from the promotions on the Games page.',
        },
      },
    },
    fi: {
      panelText: {
        catalogue: {
          eyebrow: 'Pelivalikoima',
          title: 'Kasino',
          body: 'Näet saatavilla olevat, odottavat, aktiiviset ja maksetut palkinnot selvästi erikseen.',
        },
        jackpot: {
          eyebrow: 'Jättipotti',
          title: 'Ole valmis pudotukseen',
          actionName: 'Näytä jättipottipelit',
        },
        'drops-and-wins': {
          eyebrow: 'Drops & Wins',
          title: 'Joka kierroksessa on enemmän',
          actionName: 'Näytä Pragmatic Playn pelit',
        },
        'push-pots': { eyebrow: 'Peliesittely', title: '3 Rich Oinks' },
      },
      detailsText: {
        'push-pots': {
          eyebrow: 'Peliesittely',
          heading: '3 Rich Oinks: Push Pots',
          paragraphs: [
            'Tämä peliesittely kuuluu Pelit-sivun kampanjoihin.',
            '3 Rich Oinks: Push Pots ei ole tämän esittelysivuston pelivalikoimassa, joten sitä ei voi avata eikä pelata täällä.',
          ],
          backLink: 'Takaisin peleihin',
          description: 'Peliesittely Pelit-sivun kampanjoista.',
        },
      },
    },
  },
}
