import footerBrush from '@/features/footer/backdrop/footer-brush.svg'

import styles from './FooterBackdrop.module.scss'

/**
 * The brush shape of the reference behind the providers panel and the footer,
 * in px at the 1600 px reference width: its size, its offset from the top
 * left corner of the footer area, and the first row of the art that is solid
 * plum across the whole 1600 px frame.
 */
export const footerBrushShape = {
  referenceWidth: 1600,
  width: 2308,
  height: 874,
  left: -200,
  top: -117.8,
  firstSolidRow: 305,
} as const

function percentOfReference(length: number): string {
  return `${(length / footerBrushShape.referenceWidth) * 100}%`
}

/**
 * The position and size of the brush. At 1600 px and wider it is the
 * reference shape, centred in the window. Below 1600 px it scales with the
 * window and keeps its proportions, so its painted edges stay behind the
 * panel on a phone. Margin percentages follow the width of the footer area,
 * so the top offset scales with the shape.
 */
export function footerBrushStyle() {
  const { width, left, top, referenceWidth } = footerBrushShape
  const centreOffset = referenceWidth / 2 - left
  return {
    inlineSize: `min(${percentOfReference(width)}, ${width}px)`,
    insetInlineStart: `calc(50% - min(${percentOfReference(centreOffset)}, ${centreOffset}px))`,
    marginBlockStart: `calc(-1 * min(${percentOfReference(-top)}, ${-top}px))`,
  }
}

/**
 * The height of the ink surface: from the top of the footer area to the first
 * solid row of the brush, at the scale of the brush. Below that row the
 * footer area is plum, so on a narrow window, where the scaled brush is
 * shorter than the panel, no ink band ends in a straight line above the
 * footer. Padding percentages follow the width of the footer area, as the
 * brush does.
 */
export function footerInkBandStyle() {
  const { top, firstSolidRow } = footerBrushShape
  const solidRow = `min(${percentOfReference(firstSolidRow)}, ${firstSolidRow}px)`
  const offset = `min(${percentOfReference(-top)}, ${-top}px)`
  return { paddingBlockStart: `max(0px, calc(${solidRow} - ${offset}))` }
}

/**
 * The surfaces cover the 1600 px frame of the reference. In a wider
 * window it fades out from the frame edges to the window edges, so it never
 * ends in a hard line beside the brush.
 */
export function footerInkStyle() {
  const half = footerBrushShape.referenceWidth / 2
  const frameStart = `max(0px, calc(50% - ${half}px))`
  const frameEnd = `min(100%, calc(50% + ${half}px))`
  const mask = `linear-gradient(to right, transparent 0, black ${frameStart}, black ${frameEnd}, transparent 100%)`
  return { maskImage: mask, WebkitMaskImage: mask }
}

/**
 * The backdrop of the footer area in the reference: the dark ink surface at
 * the top, the plum surface below it, and the painted plum shape over both. The footer content paints its own plum
 * surface over the lower part of the shape. It is a decoration: pass it
 * to the `footerBackdrop` slot, which hides it from assistive technology and
 * crops it at the edges of the footer area.
 */
export function FooterBackdrop() {
  return (
    <div className={styles.backdrop} style={footerInkStyle()}>
      <div className={styles.ink} style={footerInkBandStyle()} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={styles.brush}
        src={footerBrush.src}
        width={footerBrush.width}
        height={footerBrush.height}
        alt=""
        style={footerBrushStyle()}
      />
    </div>
  )
}
