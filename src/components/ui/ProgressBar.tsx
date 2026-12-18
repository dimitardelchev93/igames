import type { ComponentPropsWithRef } from 'react'

import { joinClassNames } from '@/utils/classNames'

import styles from './ProgressBar.module.scss'

export type ProgressBarProps = Omit<
  ComponentPropsWithRef<'progress'>,
  'value' | 'max' | 'children' | 'aria-label'
> &
  Readonly<{
    /** A value from 0 to 100. Values outside the range are clamped. */
    value: number
    /** The name of the bar, for example "Experience to level 8". */
    label: string
    /** How a screen reader says the value, for example "82%". */
    valueText?: string
  }>

/**
 * Keeps a progress value inside 0 to 100.
 */
export function clampProgress(value: number): number {
  if (!Number.isFinite(value)) {
    return 0
  }
  return Math.min(100, Math.max(0, value))
}

/**
 * A 5 px native progress bar: a faint track and a violet fill. It takes the
 * width of its container, so the same component serves the desktop and the
 * phone level strip. The visible value text belongs to the caller.
 */
export function ProgressBar({
  value,
  label,
  valueText,
  className,
  ...progressProps
}: ProgressBarProps) {
  return (
    <progress
      {...progressProps}
      max={100}
      value={clampProgress(value)}
      aria-label={label}
      aria-valuetext={valueText}
      className={joinClassNames(styles.bar, className)}
    />
  )
}
