import type { ReactNode } from 'react'

import styles from './GallerySection.module.scss'

export type GallerySectionFrameProps = Readonly<{
  /** The anchor ID that the gallery navigation links to. */
  id: string
  title: string
  summary: string
  children: ReactNode
}>

/**
 * The frame of one gallery section: a region named by its level-two
 * heading, the summary below the heading, then the content of the section.
 * The component sections and the foundation pages share it.
 */
export function GallerySectionFrame({ id, title, summary, children }: GallerySectionFrameProps) {
  const titleId = `${id}-title`
  return (
    <section id={id} aria-labelledby={titleId} className={styles.section}>
      <h2 id={titleId} className={styles.title}>
        {title}
      </h2>
      <p className={styles.summary}>{summary}</p>
      {children}
    </section>
  )
}
