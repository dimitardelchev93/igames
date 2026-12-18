import { decorationAttribute } from '@/config/layoutAttributes'
import { PageTexture } from '@/features/games/components/PageTexture'

import type { GalleryEntry } from '../galleryEntry'
import { Specimen, SpecimenGroup } from '../Specimen'
import styles from './PageTextureEntry.module.scss'

function PageTextureExamples() {
  return (
    <SpecimenGroup title="on the page background">
      <Specimen state="from the page top to the end of the texture, cropped at the box edges" wide>
        <div className={styles.page}>
          <div className={styles.layer} aria-hidden="true" {...{ [decorationAttribute]: '' }}>
            <PageTexture />
          </div>
        </div>
      </Specimen>
    </SpecimenGroup>
  )
}

export const pageTextureGalleryEntry: GalleryEntry = {
  id: 'page-texture',
  title: 'Page texture',
  summary:
    'The plum brush texture behind the right side of the Games page, from the category row down to the article separator. It is one vector picture in the background slot of the page shell: hidden from assistive technology, behind each content surface and cropped at the window edges. From 1600 px it keeps its reference size and its distance from the content column and the page top, and it continues to the right with the window; below 1600 px it scales with the window.',
  placements: [{ variant: 'decoration', uses: ['Games page: background slot, behind main'] }],
  Examples: PageTextureExamples,
}
