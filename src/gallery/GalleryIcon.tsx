import type { StaticImageData } from 'next/image'

import bellEcho from '@/assets/icons/bell-echo.svg'
import bell from '@/assets/icons/bell.svg'
import check from '@/assets/icons/check.svg'
import chevronRight from '@/assets/icons/chevron-right.svg'
import flagFi from '@/assets/icons/flag-fi.svg'
import flagGb from '@/assets/icons/flag-gb.svg'
import globe from '@/assets/icons/globe.svg'
import gridEcho from '@/assets/icons/grid-echo.svg'
import grid from '@/assets/icons/grid.svg'
import giftEcho from '@/assets/icons/gift-echo.svg'
import gift from '@/assets/icons/gift.svg'
import menu from '@/assets/icons/menu.svg'
import star from '@/assets/icons/star.svg'
import wheelEcho from '@/assets/icons/wheel-echo.svg'
import wheel from '@/assets/icons/wheel.svg'

import styles from './GalleryIcon.module.scss'

type IconLayer = Readonly<{ file: StaticImageData; left: number; top: number }>

type IconDrawing = Readonly<{ box: number; layers: readonly IconLayer[] }>

/**
 * The header and chip icons are painted in one or two layers, a line drawing
 * and a fainter echo, placed in a 20, 19 or 16 px box. The footer icons and
 * the two flags have one layer in a 14 or 16 px box. Positions in px are the reference
 * insets of each layer. The single-layer icons fill their box.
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
  chevronRight: { box: 19, layers: [{ file: chevronRight, left: 0, top: 0 }] },
  menu: { box: 24, layers: [{ file: menu, left: 0, top: 0 }] },
  grid: {
    box: 16,
    layers: [
      { file: grid, left: 1.65, top: 1.65 },
      { file: gridEcho, left: 2.333, top: 1.933 },
    ],
  },
  star: { box: 16, layers: [{ file: star, left: 1.597, top: 1.317 }] },
  globe: { box: 14, layers: [{ file: globe, left: 0, top: 0 }] },
  check: { box: 14, layers: [{ file: check, left: 0.441, top: 0.441 }] },
  flagFi: { box: 16, layers: [{ file: flagFi, left: 0, top: 2 }] },
  flagGb: { box: 16, layers: [{ file: flagGb, left: 0, top: 2 }] },
} as const satisfies Record<string, IconDrawing>

export type GalleryIconName = keyof typeof iconDrawings

/**
 * Draws one reference icon for the gallery. The icon is decorative: the
 * control around it carries the name. A plain img keeps the hashed URL and
 * the size of the static file; the image optimizer does not process SVG.
 */
export function GalleryIcon({ name }: { name: GalleryIconName }) {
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
