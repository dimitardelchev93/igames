import type { ComponentType } from 'react'

import { ColourFoundation } from './ColourFoundation'
import type { FoundationHeading } from './FoundationSection'
import { IconFoundation } from './IconFoundation'
import { LineFoundation } from './LineFoundation'
import { SpacingFoundation } from './SpacingFoundation'
import { TypeFoundation } from './TypeFoundation'

export type GalleryFoundation = FoundationHeading &
  Readonly<{ Page: ComponentType<FoundationHeading> }>

/**
 * The foundation pages, at the top of the gallery, before the components.
 * This list is the one source of each page's anchor ID and heading: the
 * gallery navigation links to the ID, and each page renders both.
 */
export const galleryFoundations: readonly GalleryFoundation[] = [
  { id: 'type', title: 'Type', Page: TypeFoundation },
  { id: 'spacing', title: 'Spacing', Page: SpacingFoundation },
  { id: 'colours', title: 'Colours', Page: ColourFoundation },
  { id: 'lines', title: 'Lines, radius and shadows', Page: LineFoundation },
  { id: 'icons', title: 'Icons', Page: IconFoundation },
]
