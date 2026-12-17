import type { ReactNode } from 'react'

import sectionStyles from '../GallerySection.module.scss'
import styles from './Foundations.module.scss'

/**
 * One foundation page of the gallery: the tokens of one kind, each drawn
 * with its name.
 */
export function FoundationSection({
  id,
  title,
  summary,
  children,
}: {
  id: string
  title: string
  summary: string
  children: ReactNode
}) {
  const titleId = `${id}-title`
  return (
    <section id={id} aria-labelledby={titleId} className={sectionStyles.section}>
      <h2 id={titleId} className={sectionStyles.title}>
        {title}
      </h2>
      <p className={sectionStyles.summary}>{summary}</p>
      <div className={styles.groups}>{children}</div>
    </section>
  )
}

/**
 * A named group of tokens on a foundation page.
 */
export function FoundationGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={styles.group}>
      <h3 className={sectionStyles.subtitle}>{title}</h3>
      {children}
    </div>
  )
}
