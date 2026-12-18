import pageTexture from '@/features/games/art/page-texture.svg'

import styles from './PageTexture.module.scss'

/**
 * The brush texture of the reference behind the Games page, in px at the
 * 1600 px reference width: its size, its offset from the start of the
 * content column, and its offset from the top of the page.
 */
export const pageTextureShape = {
  referenceWidth: 1600,
  width: 2134.23,
  height: 1457.74,
  columnOffset: 621.75,
  top: 457.68,
} as const

function percentOfReference(length: number): string {
  return `${Number(((length / pageTextureShape.referenceWidth) * 100).toFixed(4))}%`
}

/**
 * The start of the content column in the box of the texture layer, which
 * spans the window: the gutter, or the side of the centred column.
 */
const contentColumnStart =
  'max(var(--layout-gutter), calc((100% - var(--layout-content-max-width)) / 2))'

/**
 * The position and size of the texture. At 1600 px and wider it is the
 * reference shape at the same distance from the content column, and it
 * continues to the right with the window. Below 1600 px it scales with the
 * window. Margin percentages follow the width of the layer, so the top offset
 * scales with the shape.
 */
export function pageTextureStyle() {
  const { width, columnOffset, top } = pageTextureShape
  return {
    inlineSize: `min(${percentOfReference(width)}, ${width}px)`,
    insetInlineStart: `calc(${contentColumnStart} + min(${percentOfReference(columnOffset)}, ${columnOffset}px))`,
    marginBlockStart: `min(${percentOfReference(top)}, ${top}px)`,
  }
}

/**
 * The plum brush texture behind the right side of the Games page, from the
 * category row down to the article separator. It is a decoration: pass it to
 * the `background` slot of the Games page shell, which hides it from
 * assistive technology, puts it behind each content surface and crops it at
 * the window edges.
 */
export function PageTexture() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={styles.texture}
      src={pageTexture.src}
      width={pageTexture.width}
      height={pageTexture.height}
      alt=""
      decoding="async"
      style={pageTextureStyle()}
    />
  )
}
