import type { Picture, PictureVariant } from '@/features/games/types/catalogue'

/**
 * The narrowest variant that is at least as wide as the request, or the
 * widest variant. An image loader of the page calls it as a CMS image API
 * would be called, with the width that the browser asks for.
 */
export function pickPictureVariant(picture: Picture, width: number): PictureVariant {
  const widest = picture.variants[picture.variants.length - 1]
  if (!widest) throw new Error(`The picture ${picture.id} has no variant.`)
  return picture.variants.find((variant) => variant.width >= width) ?? widest
}

export function getPictureSrcSet(picture: Picture): string {
  return picture.variants.map(({ src, width }) => `${src} ${width}w`).join(', ')
}
