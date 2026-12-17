import { ProgressBar } from '@/components/ui/ProgressBar'

import type { GalleryEntry } from '../galleryEntry'
import { Specimen, SpecimenGroup } from '../Specimen'
import styles from './ProgressBarEntry.module.scss'

function ProgressBarExamples() {
  return (
    <>
      <SpecimenGroup title="desktop width">
        <Specimen state="82%, at most 1083 px" wide>
          <div className={styles.desktop}>
            <ProgressBar value={82} label="Experience to level 8" valueText="82%" />
          </div>
        </Specimen>
      </SpecimenGroup>
      <SpecimenGroup title="phone width">
        <Specimen state="82%, 173 px">
          <div className={styles.phone}>
            <ProgressBar value={82} label="Experience to level 8, phone" valueText="82%" />
          </div>
        </Specimen>
        <Specimen state="0%">
          <div className={styles.phone}>
            <ProgressBar value={0} label="Experience to level 1" valueText="0%" />
          </div>
        </Specimen>
        <Specimen state="100%">
          <div className={styles.phone}>
            <ProgressBar value={100} label="Experience to level 9" valueText="100%" />
          </div>
        </Specimen>
      </SpecimenGroup>
    </>
  )
}

function ProgressBarFrameExamples() {
  return <ProgressBar value={82} label="Experience to level 8" valueText="82%" />
}

export const progressBarGalleryEntry: GalleryEntry = {
  id: 'progress-bar',
  title: 'ProgressBar',
  summary:
    'A native progress bar, 5 px high, that fills its container. The level strip adds the visible "Level 7" and "82%" text around it.',
  placements: [
    { variant: 'one look', uses: ['Level strip: desktop (1083 px) and phone (173 px)'] },
  ],
  Examples: ProgressBarExamples,
  FrameExamples: ProgressBarFrameExamples,
}
