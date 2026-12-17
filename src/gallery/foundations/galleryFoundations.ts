import type { ComponentType } from 'react'

import { ColourFoundation } from './ColourFoundation'
import { IconFoundation } from './IconFoundation'
import { LineFoundation } from './LineFoundation'
import { SpacingFoundation } from './SpacingFoundation'
import { TypeFoundation } from './TypeFoundation'

export type GalleryFoundation = Readonly<{ id: string; title: string; Page: ComponentType }>

/**
 * The foundation pages, at the top of the gallery, before the components.
 */
export const galleryFoundations: readonly GalleryFoundation[] = [
  { id: 'type', title: 'Type', Page: TypeFoundation },
  { id: 'spacing', title: 'Spacing', Page: SpacingFoundation },
  { id: 'colours', title: 'Colours', Page: ColourFoundation },
  { id: 'lines', title: 'Lines, radius and shadows', Page: LineFoundation },
  { id: 'icons', title: 'Icons', Page: IconFoundation },
]
