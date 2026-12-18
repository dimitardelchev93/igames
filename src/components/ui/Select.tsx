import type { ComponentPropsWithRef, ReactNode } from 'react'
import { useId } from 'react'

import chevronDown from '@/assets/icons/chevron-down.svg'
import { joinClassNames } from '@/utils/classNames'

import styles from './Select.module.scss'

export type SelectProps = Omit<ComponentPropsWithRef<'select'>, 'children' | 'multiple'> &
  Readonly<{
    /** The visible label above the box, for example "Sort". */
    label: string
    /** The option elements. */
    children: ReactNode
  }>

/**
 * A native single select with the reference look: a visible caps label, a
 * 42 px box and a chevron. The browser draws the open list, so it works with
 * the keyboard, touch and screen readers as each platform expects.
 */
export function Select({ label, children, className, id, ...selectProps }: SelectProps) {
  const generatedId = useId()
  const selectId = id ?? generatedId
  return (
    <div className={joinClassNames(styles.field, className)}>
      <label htmlFor={selectId} className={styles.label}>
        {label}
      </label>
      <div className={styles.control}>
        <select {...selectProps} id={selectId} className={styles.select}>
          {children}
        </select>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={chevronDown.src}
          width={chevronDown.width}
          height={chevronDown.height}
          alt=""
          className={styles.chevron}
        />
      </div>
    </div>
  )
}
