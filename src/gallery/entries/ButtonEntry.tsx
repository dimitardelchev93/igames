import { Button } from '@/components/ui/Button'

import { longFinnishLabels } from '../utils/galleryContent'
import type { GalleryEntry } from '../galleryEntry'
import { Specimen, SpecimenGroup } from '../Specimen'
import { gamesPageRoute } from '@/gallery/utils/galleryRoutes'

function ButtonExamples() {
  return (
    <>
      <SpecimenGroup title="primary">
        <Specimen state="Default (hover and press it)">
          <Button variant="primary">Deposit</Button>
        </Specimen>
        <Specimen state="As a link">
          <Button variant="primary" href={gamesPageRoute}>
            Games page
          </Button>
        </Specimen>
        <Specimen state="Disabled">
          <Button variant="primary" disabled>
            Deposit
          </Button>
        </Specimen>
        <Specimen state="Pending">
          <Button variant="primary" pending>
            Read More
          </Button>
        </Specimen>
        <Specimen state="Long Finnish label">
          <Button variant="primary">{longFinnishLabels.action}</Button>
        </Specimen>
      </SpecimenGroup>
      <SpecimenGroup title="secondary">
        <Specimen state="Default (hover and press it)">
          <Button variant="secondary">Load More</Button>
        </Specimen>
        <Specimen state="Disabled">
          <Button variant="secondary" disabled>
            Load More
          </Button>
        </Specimen>
        <Specimen state="Pending">
          <Button variant="secondary" pending>
            Load More
          </Button>
        </Specimen>
        <Specimen state="Long Finnish word">
          <Button variant="secondary">{longFinnishLabels.word}</Button>
        </Specimen>
      </SpecimenGroup>
    </>
  )
}

function ButtonFrameExamples() {
  return (
    <>
      <Button variant="primary">Read More</Button>
      <Button variant="secondary">Load More</Button>
      <Button variant="primary">{longFinnishLabels.action}</Button>
      <Button variant="secondary">{longFinnishLabels.word}</Button>
    </>
  )
}

export const buttonGalleryEntry: GalleryEntry = {
  id: 'button',
  title: 'Button',
  summary:
    'A text action, as a native button or as a link. The size follows the variant. Pending keeps the width and the name.',
  placements: [
    {
      variant: 'primary',
      uses: ['Header: Deposit (desktop row, phone menu)', 'Article: Read More'],
    },
    { variant: 'secondary', uses: ['Catalogue: Load More below the grid'] },
  ],
  Examples: ButtonExamples,
  FrameExamples: ButtonFrameExamples,
}
