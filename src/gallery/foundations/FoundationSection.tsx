import type { ReactNode } from 'react'

import sectionStyles from '../GallerySection.module.scss'
import { GallerySectionFrame } from '../GallerySectionFrame'
import styles from './Foundations.module.scss'

/**
 * The anchor ID and the heading of one foundation page. The gallery registry
 * owns both, and the navigation links to the same ID.
 */
export type FoundationHeading = Readonly<{ id: string; title: string }>

/**
 * One foundation page of the gallery: the tokens of one kind, each drawn
 * with its name.
 */
export function FoundationSection({
  id,
  title,
  summary,
  children,
}: FoundationHeading & Readonly<{ summary: string; children: ReactNode }>) {
  return (
    <GallerySectionFrame id={id} title={title} summary={summary}>
      <div className={styles.groups}>{children}</div>
    </GallerySectionFrame>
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
