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
 * - picture: one picture that covers the whole panel.
 */
export type PromotionArt = Readonly<{
  kind: 'layered' | 'picture'
  standard: StaticImageData
  double: StaticImageData
}>

/** Where the arrow button of a panel leads: a catalogue filter of the Games page. */
export type PromotionTarget =
  | Readonly<{ kind: 'category'; category: CategoryId }>
  | Readonly<{ kind: 'supplier'; supplier: SupplierId }>

/**
 * hero: the large title of the first panel. standard: the title of the
 * other text panels.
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
  | Readonly<{ id: PromotionId; kind: 'picture'; art: PromotionArt }>

export type PromotionPanelText = Readonly<{
  /** The violet label above the title. */
  eyebrow?: string
  /** The title; the panel adds the violet full stop of the reference. */
  title?: string
  body?: string
  /** The accessible name of the arrow button. */
  actionName?: string
  /** The text alternative of a picture panel. */
  pictureName?: string
}>

export type PromotionsShared = Readonly<{
  /** The panels in the order of the reference. */
  panels: readonly PromotionPanelShared[]
}>

export type PromotionsText = Readonly<{
  /** The text of each panel, by panel id. */
  panelText: Readonly<Record<PromotionId, PromotionPanelText>>
}>

/**
 * The promotion rail of the Games page: four panels in the order of the
 * reference. The first three are text panels with layered art; the fourth is
 * a picture panel. The text of the first three panels is the reference text.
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
        art: { kind: 'layered', standard: jackpotArt, double: jackpotArtDouble },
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
        kind: 'picture',
        art: { kind: 'picture', standard: pushPotsArt, double: pushPotsArtDouble },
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
        'push-pots': { pictureName: '3 Rich Oinks: Push Pots' },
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
        'push-pots': { pictureName: '3 Rich Oinks: Push Pots' },
      },
    },
  },
}
