import { ProvidersPanel } from '@/features/providers/components/ProvidersPanel'

import type { GalleryEntry } from '../galleryEntry'
import { Specimen, SpecimenGroup } from '../Specimen'
import styles from './ProvidersEntry.module.scss'

function ProvidersExamples() {
  return (
    <SpecimenGroup title="on the footer surface">
      <Specimen state="English" wide>
        <div className={styles.surface}>
          <ProvidersPanel language="en" headingId="providers-heading-gallery-en" />
        </div>
      </Specimen>
      <Specimen state="Finnish (longer heading)" wide>
        <div className={styles.surface} lang="fi">
          <ProvidersPanel language="fi" headingId="providers-heading-gallery-fi" />
        </div>
      </Specimen>
    </SpecimenGroup>
  )
}

function ProvidersFrameExamples({ frameWidth }: Readonly<{ frameWidth: number }>) {
  return (
    <div className={styles.surface}>
      <ProvidersPanel language="fi" headingId={`providers-heading-frame-${frameWidth}`} />
    </div>
  )
}

export const providersGalleryEntry: GalleryEntry = {
  id: 'providers',
  title: 'Providers panel',
  summary:
    'The panel above the footer of the Games page: a star, the eyebrow, the h2 that names the providers region, and a Rail of 18 provider tiles with a fade over its end. Each tile is a link whose only content is the logo; a provider website opens in a new tab with no opener, and the link name says so. One Game has no known website, so its tile is a placeholder link to the catalogue filtered by One Game. The text comes from the content layer, the link labels from the dictionary.',
  placements: [{ variant: 'panel', uses: ['Games page: providers slot, above the footer'] }],
  Examples: ProvidersExamples,
  FrameExamples: ProvidersFrameExamples,
}
