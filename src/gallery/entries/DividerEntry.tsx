import { Divider } from '@/components/ui/Divider'

import type { GalleryEntry } from '../galleryEntry'
import { Specimen, SpecimenGroup } from '../Specimen'
import styles from './DividerEntry.module.scss'

function DividerExamples() {
  return (
    <SpecimenGroup title="tone, on the footer surface">
      <Specimen state="standard" wide>
        <div className={styles.surface}>
          <Divider />
        </div>
      </Specimen>
      <Specimen state="subtle" wide>
        <div className={styles.surface}>
          <Divider tone="subtle" />
        </div>
      </Specimen>
    </SpecimenGroup>
  )
}

export const dividerGalleryEntry: GalleryEntry = {
  id: 'divider',
  title: 'Divider',
  summary:
    'A line between two parts of the content, drawn as an hr, so a screen reader announces the break. It takes the full width and sets no space of its own. A line that only frames a box is a border of that box.',
  placements: [
    { variant: 'standard', uses: ['Footer: the line above the licence text'] },
    { variant: 'subtle', uses: ['Footer: the line above the copyright line'] },
  ],
  Examples: DividerExamples,
  FrameExamples: DividerExamples,
}
