import type { ComponentType } from 'react'

/**
 * Where a variant of a component appears on the page.
 */
export type ComponentPlacement = Readonly<{ variant: string; uses: readonly string[] }>

/**
 * One component in the gallery. A task that adds a shared component writes
 * one entry file in `src/gallery/entries/` and adds one line to
 * `galleryEntries`.
 *
 * - `Examples` shows each variant and each state at its natural size.
 * - `FrameExamples` is what each container-width frame shows. It gets the
 *   width of its frame. Leave it out for a part that does not depend on its
 *   container, such as a dialog in the top layer.
 */
export type GalleryEntry = Readonly<{
  id: string
  title: string
  summary: string
  placements: readonly ComponentPlacement[]
  Examples: ComponentType
  FrameExamples?: ComponentType<Readonly<{ frameWidth: number }>>
}>
