import { IconButton } from '@/components/ui/IconButton'

import { GalleryIcon } from '../GalleryIcon'
import { longFinnishLabels } from '../utils/galleryContent'
import type { GalleryEntry } from '../galleryEntry'
import { HeaderCountsDemo } from '../HeaderCountsDemo'
import { Specimen, SpecimenGroup } from '../Specimen'

function IconButtonExamples() {
  return (
    <>
      <SpecimenGroup title="quiet">
        <Specimen state="Default">
          <IconButton variant="quiet" label="Wheel">
            <GalleryIcon name="wheel" />
          </IconButton>
        </Specimen>
        <Specimen state="With a count">
          <IconButton variant="quiet" label="Rewards, 2 new" badge={2}>
            <GalleryIcon name="gift" />
          </IconButton>
        </Specimen>
        <Specimen state="With a count">
          <IconButton variant="quiet" label="Info centre, 2 new" badge={2}>
            <GalleryIcon name="bell" />
          </IconButton>
        </Specimen>
        <Specimen state="Count 0: no badge">
          <IconButton variant="quiet" label="Info centre" badge={0}>
            <GalleryIcon name="bell" />
          </IconButton>
        </Specimen>
        <Specimen state="Disabled">
          <IconButton variant="quiet" label="Wheel" disabled>
            <GalleryIcon name="wheel" />
          </IconButton>
        </Specimen>
        <Specimen state="Long Finnish name, two-digit count">
          <IconButton variant="quiet" label={longFinnishLabels.iconName} badge={12}>
            <GalleryIcon name="gift" />
          </IconButton>
        </Specimen>
      </SpecimenGroup>
      <SpecimenGroup title="rail">
        <Specimen state="Default">
          <IconButton variant="rail" label="Scroll categories right">
            <GalleryIcon name="chevronRight" />
          </IconButton>
        </Specimen>
        <Specimen state="Disabled (end of the rail)">
          <IconButton variant="rail" label="Scroll categories right" disabled>
            <GalleryIcon name="chevronRight" />
          </IconButton>
        </Specimen>
      </SpecimenGroup>
      <SpecimenGroup title="plain">
        <Specimen state="Default">
          <IconButton variant="plain" label="Open menu" aria-haspopup="dialog">
            <GalleryIcon name="menu" />
          </IconButton>
        </Specimen>
      </SpecimenGroup>
      <HeaderCountsDemo />
    </>
  )
}

function IconButtonFrameExamples() {
  return (
    <>
      <IconButton variant="quiet" label="Wheel">
        <GalleryIcon name="wheel" />
      </IconButton>
      <IconButton variant="quiet" label="Rewards, 2 new" badge={2}>
        <GalleryIcon name="gift" />
      </IconButton>
      <IconButton variant="rail" label="Scroll categories right">
        <GalleryIcon name="chevronRight" />
      </IconButton>
      <IconButton variant="plain" label="Open menu">
        <GalleryIcon name="menu" />
      </IconButton>
    </>
  )
}

export const iconButtonGalleryEntry: GalleryEntry = {
  id: 'icon-button',
  title: 'IconButton',
  summary:
    'An icon-only button. Its name is required and read by screen readers; the icon and the count badge are decorative. A count of 0 shows no badge.',
  placements: [
    { variant: 'quiet', uses: ['Header: Wheel, Rewards and Info centre, with count badges'] },
    { variant: 'rail', uses: ['Category strip: the forward control at the right end'] },
    { variant: 'plain', uses: ['Phone header: the menu button', 'Each dialog: the close button'] },
  ],
  Examples: IconButtonExamples,
  FrameExamples: IconButtonFrameExamples,
}
