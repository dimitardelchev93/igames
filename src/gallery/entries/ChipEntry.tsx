import { Chip } from '@/components/ui/Chip'

import { ActiveFiltersDemo } from '../ActiveFiltersDemo'
import { ChipDemo } from '../ChipDemo'
import { GalleryIcon } from '../GalleryIcon'
import { longFinnishLabels } from '../utils/galleryContent'
import type { GalleryEntry } from '../galleryEntry'
import { Specimen, SpecimenGroup } from '../Specimen'
import { gamesPageRoute } from '@/gallery/utils/galleryRoutes'

function ChipExamples() {
  return (
    <>
      <SpecimenGroup title="states">
        <Specimen state="Selected">
          <Chip selected icon={<GalleryIcon name="grid" />}>
            All
          </Chip>
        </Specimen>
        <Specimen state="Default (hover and press it)">
          <Chip icon={<GalleryIcon name="star" />}>New games</Chip>
        </Specimen>
        <Specimen state="As a link to the current page">
          <Chip href={gamesPageRoute} selected icon={<GalleryIcon name="grid" />}>
            All
          </Chip>
        </Specimen>
        <Specimen state="Disabled">
          <Chip disabled icon={<GalleryIcon name="star" />}>
            New games
          </Chip>
        </Specimen>
        <Specimen state="Long Finnish label">
          <Chip icon={<GalleryIcon name="star" />}>{longFinnishLabels.word}</Chip>
        </Specimen>
      </SpecimenGroup>
      <SpecimenGroup title="active filters (FilterChip)">
        <Specimen state="Remove one, or Clear all; long Finnish filter" wide>
          <ActiveFiltersDemo />
        </Specimen>
      </SpecimenGroup>
      <SpecimenGroup title="as filter toggles">
        <Specimen state="Select one with a click, Enter or Space">
          <ChipDemo label="Demo categories" />
        </Specimen>
      </SpecimenGroup>
    </>
  )
}

function ChipFrameExamples() {
  return <ChipDemo label="Demo categories in a frame" />
}

export const chipGalleryEntry: GalleryEntry = {
  id: 'chip',
  title: 'Chip',
  summary:
    'A category chip with a 16 px icon. A chip that changes the address is a link with aria-current; a chip that only filters is a toggle button with aria-pressed. FilterChip shows an active filter with a separate remove button.',
  placements: [
    { variant: 'selected', uses: ['Category strip: the current category'] },
    { variant: 'default', uses: ['Category strip: the other categories'] },
    {
      variant: 'FilterChip',
      uses: ['Above the results: each active filter, with "Clear suppliers"'],
    },
  ],
  Examples: ChipExamples,
  FrameExamples: ChipFrameExamples,
}
