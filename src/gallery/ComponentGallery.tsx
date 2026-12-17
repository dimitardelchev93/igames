import { mainContentId } from '@/config/landmarks'

import styles from './ComponentGallery.module.scss'
import { FocusRingTokenDemo } from './FocusRingTokenDemo'
import { galleryEntries } from './galleryEntries'
import { galleryMarker, galleryPageLayoutPath } from './galleryContent'
import { GallerySection } from './GallerySection'
import { ReferenceCheck } from './ReferenceCheck'

/**
 * The local component gallery: the token demonstration, the reference
 * check and one section for each entry of `galleryEntries`.
 */
export function ComponentGallery() {
  return (
    <main id={mainContentId} tabIndex={-1} className={styles.gallery} data-gallery={galleryMarker}>
      <div className={styles.intro}>
        <h1 className={styles.heading}>Component gallery</h1>
        <p>
          The shared components of the Games page, built from the real components and tokens. This
          page exists only in the local gallery build.
        </p>
        <p>
          <a href={galleryPageLayoutPath}>Page layout</a>: the page frame of the Games page with a
          placeholder block in each slot.
        </p>
        <nav aria-label="Gallery sections">
          <ul className={styles.contents}>
            {galleryEntries.map(({ id, title }) => (
              <li key={id}>
                <a href={`#${id}`}>{title}</a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <FocusRingTokenDemo />
      <ReferenceCheck />
      {galleryEntries.map((entry) => (
        <GallerySection key={entry.id} entry={entry} />
      ))}
    </main>
  )
}
