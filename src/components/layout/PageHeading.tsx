import type { ReactNode } from 'react'

import styles from './PageHeading.module.scss'

type PageHeadingProps = Readonly<{ id?: string; children: ReactNode }>

/**
 * The level-one heading of a page, in the display style.
 */
export function PageHeading({ id, children }: PageHeadingProps) {
  return (
    <h1 id={id} className={styles.heading}>
      {children}
    </h1>
  )
}
