/**
 * A backdrop of this folder imports as a static file: a content-hashed URL
 * and its intrinsic width and height. This narrower pattern wins over the
 * `*.svg` declaration of Next.js, which is `any`.
 */
declare module '@/features/footer/backdrop/*.svg' {
  import type { StaticImageData } from 'next/image'

  const content: StaticImageData
  export default content
}
