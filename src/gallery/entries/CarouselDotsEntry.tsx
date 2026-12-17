import { DotsDemo } from '../DotsDemo'
import type { GalleryEntry } from '../galleryEntry'
import { Specimen, SpecimenGroup } from '../Specimen'

function CarouselDotsExamples() {
  return (
    <SpecimenGroup title="tones">
      <Specimen state="subtle: current dot and 20% rings">
        <DotsDemo label="Promotion slides" tone="subtle" />
      </Specimen>
      <Specimen state="muted: current dot and 40% rings">
        <DotsDemo label="Article slides" tone="muted" />
      </Specimen>
      <Specimen state="Finnish labels">
        <DotsDemo label="Artikkelin diat" tone="muted" language="fi" />
      </Specimen>
    </SpecimenGroup>
  )
}

function CarouselDotsFrameExamples() {
  return (
    <>
      <DotsDemo label="Promotion slides" tone="subtle" />
      <DotsDemo label="Article slides" tone="muted" />
    </>
  )
}

export const carouselDotsGalleryEntry: GalleryEntry = {
  id: 'carousel-dots',
  title: 'CarouselDots',
  summary:
    'The slide picker of a rail: a named group of native buttons, one for each slide, with aria-current on the current one. Each dot has a 24 × 24 px target.',
  placements: [
    { variant: 'subtle', uses: ['Promotion rail, below the panels'] },
    { variant: 'muted', uses: ['Article panel, below Read More'] },
  ],
  Examples: CarouselDotsExamples,
  FrameExamples: CarouselDotsFrameExamples,
}
