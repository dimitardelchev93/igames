import type { GalleryEntry } from './galleryEntry'
import styles from './GallerySection.module.scss'
import { WidthFrames } from './WidthFrames'

/**
 * One component of the gallery: where it appears on the page, its variants
 * and states, and the same component at several container widths.
 */
export function GallerySection({
  entry: { id, title, summary, placements, Examples, FrameExamples },
}: {
  entry: GalleryEntry
}) {
  const titleId = `${id}-title`
  return (
    <section id={id} aria-labelledby={titleId} className={styles.section}>
      <h2 id={titleId} className={styles.title}>
        {title}
      </h2>
      <p className={styles.summary}>{summary}</p>
      <h3 className={styles.subtitle}>Where it appears</h3>
      <ul className={styles.placements}>
        {placements.map(({ variant, uses }) => (
          <li key={variant}>
            <strong>{variant}</strong>: {uses.join('; ')}
          </li>
        ))}
      </ul>
      <h3 className={styles.subtitle}>Variants and states</h3>
      <div className={styles.examples}>
        <Examples />
      </div>
      {FrameExamples ? (
        <>
          <h3 className={styles.subtitle}>At container widths</h3>
          <WidthFrames
            label={title}
            renderFrame={(frameWidth) => <FrameExamples frameWidth={frameWidth} />}
          />
        </>
      ) : null}
    </section>
  )
}
