import { DialogDemos } from '../DialogDemos'
import { FilterFormDemo } from '../FilterFormDemo'
import type { GalleryEntry } from '../galleryEntry'
import { PlacementSwitchDemo } from '../PlacementSwitchDemo'
import { ShortWindowDialogDemo } from '../ShortWindowDialogDemo'
import { Specimen, SpecimenGroup } from '../Specimen'

function DialogExamples() {
  return (
    <>
      <DialogDemos />
      <ShortWindowDialogDemo />
      <SpecimenGroup title="filter form in three presentations">
        <Specimen
          state="Whole screen below 600 px, drawer from 600 px, sidebar from 1100 px; resize while it is open"
          wide
        >
          <FilterFormDemo />
        </Specimen>
      </SpecimenGroup>
      <SpecimenGroup title="placement change while open">
        <Specimen state="Change the placement inside the dialog">
          <PlacementSwitchDemo />
        </Specimen>
      </SpecimenGroup>
    </>
  )
}

export const dialogGalleryEntry: GalleryEntry = {
  id: 'dialog',
  title: 'Dialog',
  summary:
    'A modal dialog in the top layer. One dialog is open at a time. Focus moves to the marked control of the view or to the title, stays inside, and returns to the opener; Escape and the close button close it; the page behind does not scroll. A resize while it is open keeps it correct. The caller can change the placement while it is open, keep actions in sight, and name the element that gets focus after the close.',
  placements: [
    { variant: 'center', uses: ['Account UI', 'Game details and the sign-in view'] },
    { variant: 'drawer, end side', uses: ['Phone menu'] },
    {
      variant: 'sheet-then-drawer, start side',
      uses: ['A bottom sheet on phones, a drawer from 600 px'],
    },
    {
      variant: 'screen-then-drawer, start side',
      uses: ['Filter form: the whole screen on phones, a drawer from 600 px, then the sidebar'],
    },
  ],
  Examples: DialogExamples,
}
