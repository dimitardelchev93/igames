import { Notice } from '@/components/ui/Notice'

import { NoticeDemo } from '../NoticeDemo'
import type { GalleryEntry } from '../galleryEntry'
import { Specimen, SpecimenGroup } from '../Specimen'
import styles from './FieldEntry.module.scss'

function NoticeExamples() {
  return (
    <SpecimenGroup title="tones">
      <Specimen state="info (role status)">
        <div className={styles.wide}>
          <Notice tone="info" title="Saved">
            Demo game is in your favourites.
          </Notice>
        </div>
      </Specimen>
      <Specimen state="error (role alert)">
        <div className={styles.wide}>
          <Notice tone="error" title="Not saved">
            The game could not be saved. Try again.
          </Notice>
        </div>
      </Specimen>
      <Specimen state="Appears after an action">
        <NoticeDemo />
      </Specimen>
    </SpecimenGroup>
  )
}

export const noticeGalleryEntry: GalleryEntry = {
  id: 'notice',
  title: 'Notice',
  summary:
    'A short message in the flow of the page, with no time-out. Info uses role status and is read politely; error uses role alert and is read at once.',
  placements: [
    { variant: 'info', uses: ['A destination that is not available', 'A saved game'] },
    { variant: 'error', uses: ['A save that failed'] },
  ],
  Examples: NoticeExamples,
}
