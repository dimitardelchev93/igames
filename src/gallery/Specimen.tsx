import type { ReactNode } from 'react'

import { joinClassNames } from '@/utils/classNames'

import styles from './Specimen.module.scss'

/**
 * A named group of specimens, for example one variant in each of its states.
 */
export function SpecimenGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={styles.group}>
      <h4 className={styles.groupTitle}>{title}</h4>
      <ul className={styles.list}>{children}</ul>
    </div>
  )
}

/**
 * One component in one state, with the state named above it.
 */
export function Specimen({
  state,
  wide = false,
  children,
}: {
  state: string
  /** The specimen takes the whole row, for a part that fills its container. */
  wide?: boolean
  children: ReactNode
}) {
  return (
    <li className={joinClassNames(styles.specimen, wide ? styles.wide : null)}>
      <span className={styles.state}>{state}</span>
      <div className={styles.sample}>{children}</div>
    </li>
  )
}
