import type { ComponentPropsWithRef, ReactNode } from 'react'

import { joinClassNames } from '@/utils/classNames'

import styles from './Checkbox.module.scss'

export type CheckboxProps = Omit<ComponentPropsWithRef<'input'>, 'type' | 'children'> &
  Readonly<{
    /** The visible label. The whole 38 px row is the target. */
    children: ReactNode
  }>

/**
 * A native checkbox in a filter row: a 16 px box and the label, in one label
 * element, so a click anywhere on the row toggles the box.
 */
export function Checkbox({ children, className, ...inputProps }: CheckboxProps) {
  return (
    <label className={joinClassNames(styles.row, className)}>
      <input {...inputProps} type="checkbox" className={styles.box} />
      <span className={styles.label}>{children}</span>
    </label>
  )
}
