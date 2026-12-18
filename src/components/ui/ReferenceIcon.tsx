import type { StaticImageData } from 'next/image'

import bellEcho from '@/assets/icons/bell-echo.svg'
import bell from '@/assets/icons/bell.svg'
import calendarCheckEcho from '@/assets/icons/calendar-check-echo.svg'
import calendarCheckWarmEcho from '@/assets/icons/calendar-check-warm-echo.svg'
import calendarCheckWarm from '@/assets/icons/calendar-check-warm.svg'
import calendarCheck from '@/assets/icons/calendar-check.svg'
import casinoChip from '@/assets/icons/casino-chip.svg'
import check from '@/assets/icons/check.svg'
import chevronDown from '@/assets/icons/chevron-down.svg'
import chevronRightSmall from '@/assets/icons/chevron-right-small.svg'
import chevronRight from '@/assets/icons/chevron-right.svg'
import crownEcho from '@/assets/icons/crown-echo.svg'
import crown from '@/assets/icons/crown.svg'
import dice from '@/assets/icons/dice.svg'
import flagFi from '@/assets/icons/flag-fi.svg'
import flagGb from '@/assets/icons/flag-gb.svg'
import flame from '@/assets/icons/flame.svg'
import giftEcho from '@/assets/icons/gift-echo.svg'
import gift from '@/assets/icons/gift.svg'
import globe from '@/assets/icons/globe.svg'
import gridEcho from '@/assets/icons/grid-echo.svg'
import grid from '@/assets/icons/grid.svg'
import menu from '@/assets/icons/menu.svg'
import playingCard from '@/assets/icons/playing-card.svg'
import rewardTargetPhone from '@/assets/icons/reward-target-phone.svg'
import rewardTarget from '@/assets/icons/reward-target.svg'
import rouletteWheelEcho from '@/assets/icons/roulette-wheel-echo.svg'
import rouletteWheelOnLightEcho from '@/assets/icons/roulette-wheel-on-light-echo.svg'
import rouletteWheelOnLight from '@/assets/icons/roulette-wheel-on-light.svg'
import rouletteWheel from '@/assets/icons/roulette-wheel.svg'
import sparklesEcho from '@/assets/icons/sparkles-echo.svg'
import sparkles from '@/assets/icons/sparkles.svg'
import starEcho from '@/assets/icons/star-echo.svg'
import starLargeEcho from '@/assets/icons/star-large-echo.svg'
import starLarge from '@/assets/icons/star-large.svg'
import star from '@/assets/icons/star.svg'
import wheelEcho from '@/assets/icons/wheel-echo.svg'
import wheel from '@/assets/icons/wheel.svg'

import styles from './ReferenceIcon.module.scss'

type IconLayer = Readonly<{ file: StaticImageData; left: number; top: number }>

type IconDrawing = Readonly<{ box: number; layers: readonly IconLayer[] }>

/**
 * The header, chip and providers icons are painted in one or two layers, a
 * line drawing and a fainter echo, placed in a 20, 19, 16 or 30 px box. Each
 * layer keeps its own size and sits at the centre of its reference inset. The
 * second layer of the Recommended star is empty in the reference, and stays
 * so. The other icons have one layer that fills its box. The Roulette and
 * Weekly jackpots icons are drawn dark, for the light chip style; the warm
 * calendar is the same drawing in the colour of the other chip icons, for
 * the dark chip style that the page uses.
 */
const iconDrawings = {
  wheel: {
    box: 20,
    layers: [
      { file: wheel, left: 1.958, top: 1.958 },
      { file: wheelEcho, left: 2.814, top: 2.354 },
    ],
  },
  gift: {
    box: 19,
    layers: [
      { file: gift, left: 0.91, top: 1.584 },
      { file: giftEcho, left: 1.722, top: 1.958 },
    ],
  },
  bell: {
    box: 19,
    layers: [
      { file: bell, left: 3.127, top: 0.594 },
      { file: bellEcho, left: 3.938, top: 0.971 },
    ],
  },
  rewardTarget: { box: 18, layers: [{ file: rewardTarget, left: 0, top: 0 }] },
  rewardTargetPhone: { box: 18, layers: [{ file: rewardTargetPhone, left: 0, top: 0 }] },
  menu: { box: 24, layers: [{ file: menu, left: 0, top: 0 }] },
  chevronRightSmall: { box: 11.2, layers: [{ file: chevronRightSmall, left: 0, top: 0 }] },
  grid: {
    box: 16,
    layers: [
      { file: grid, left: 1.65, top: 1.65 },
      { file: gridEcho, left: 2.333, top: 1.933 },
    ],
  },
  star: {
    box: 16,
    layers: [
      { file: star, left: 1.597, top: 1.317 },
      { file: starEcho, left: 2.514, top: 1.834 },
    ],
  },
  flame: { box: 16, layers: [{ file: flame, left: 0, top: 0 }] },
  sparkles: {
    box: 16,
    layers: [
      { file: sparkles, left: 3.317, top: 1.45 },
      { file: sparklesEcho, left: 4, top: 1.733 },
    ],
  },
  playingCard: { box: 16, layers: [{ file: playingCard, left: 0, top: 0 }] },
  crown: {
    box: 16,
    layers: [
      { file: crown, left: 1.983, top: 2.649 },
      { file: crownEcho, left: 2.666, top: 2.933 },
    ],
  },
  dice: { box: 16, layers: [{ file: dice, left: 0, top: 0 }] },
  casinoChip: { box: 16, layers: [{ file: casinoChip, left: 0, top: 0 }] },
  rouletteWheel: {
    box: 16,
    layers: [
      { file: rouletteWheel, left: 1.65, top: 1.65 },
      { file: rouletteWheelEcho, left: 2.334, top: 1.934 },
    ],
  },
  rouletteWheelOnLight: {
    box: 16,
    layers: [
      { file: rouletteWheelOnLight, left: 1.65, top: 1.65 },
      { file: rouletteWheelOnLightEcho, left: 2.334, top: 1.934 },
    ],
  },
  calendarCheck: {
    box: 16,
    layers: [
      { file: calendarCheck, left: 1.65, top: 1.317 },
      { file: calendarCheckEcho, left: 2.334, top: 1.6 },
    ],
  },
  calendarCheckWarm: {
    box: 16,
    layers: [
      { file: calendarCheckWarm, left: 1.65, top: 1.317 },
      { file: calendarCheckWarmEcho, left: 2.334, top: 1.6 },
    ],
  },
  chevronRight: { box: 19, layers: [{ file: chevronRight, left: 0, top: 0 }] },
  chevronDown: { box: 14, layers: [{ file: chevronDown, left: 0, top: 3 }] },
  starLarge: {
    box: 30,
    layers: [
      { file: starLarge, left: 2.937, top: 2.063 },
      { file: starLargeEcho, left: 4.219, top: 2.656 },
    ],
  },
  globe: { box: 14, layers: [{ file: globe, left: 0, top: 0 }] },
  check: { box: 14, layers: [{ file: check, left: 0.441, top: 0.441 }] },
  flagFi: { box: 16, layers: [{ file: flagFi, left: 0, top: 2 }] },
  flagGb: { box: 16, layers: [{ file: flagGb, left: 0, top: 2 }] },
} as const satisfies Record<string, IconDrawing>

export type ReferenceIconName = keyof typeof iconDrawings

/**
 * Each drawing, in the order of the icons page of the gallery.
 */
export const referenceIconNames = Object.keys(iconDrawings) as ReferenceIconName[]

/**
 * The box size of one drawing and the number of its layers.
 */
export function describeReferenceIcon(name: ReferenceIconName): { box: number; layers: number } {
  const drawing: IconDrawing = iconDrawings[name]
  return { box: drawing.box, layers: drawing.layers.length }
}

/**
 * Draws one reference icon. The icon is decorative: the control around it
 * carries the name. A plain img keeps the hashed URL and
 * the size of the static file; the image optimizer does not process SVG.
 */
export function ReferenceIcon({ name }: Readonly<{ name: ReferenceIconName }>) {
  const drawing: IconDrawing = iconDrawings[name]
  return (
    <span className={styles.icon} style={{ inlineSize: drawing.box, blockSize: drawing.box }}>
      {drawing.layers.map(({ file, left, top }) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={file.src}
          src={file.src}
          width={file.width}
          height={file.height}
          alt=""
          className={styles.layer}
          style={{ insetInlineStart: left, insetBlockStart: top }}
        />
      ))}
    </span>
  )
}
