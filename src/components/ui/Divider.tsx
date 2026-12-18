import type { ComponentPropsWithRef } from 'react'

import { joinClassNames } from '@/utils/classNames'

import styles from './Divider.module.scss'

/**
 * standard: the line above the licence text of the footer, white at 10%.
 * subtle: the line above the copyright line of the footer, white at 8%.
 */
export type DividerTone = 'standard' | 'subtle'

export type DividerProps = Omit<ComponentPropsWithRef<'hr'>, 'children'> &
  Readonly<{
    tone?: DividerTone
  }>

/**
 * A line that separates two parts of the content, drawn as an `<hr>`, so a
 * screen reader announces the break. A line that only decorates a box is a
 * border of that box, not a Divider.
 */
export function Divider({ tone = 'standard', className, ...hrProps }: DividerProps) {
  return <hr {...hrProps} className={joinClassNames(styles.divider, styles[tone], className)} />
}
