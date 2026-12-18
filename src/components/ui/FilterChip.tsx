import type { ComponentPropsWithRef } from 'react'

import { joinClassNames } from '@/utils/classNames'

import styles from './FilterChip.module.scss'

export type FilterChipProps = Readonly<{
  /** The active filter, for example "Slots". It also names the group. */
  label: string
  onRemove: () => void
  /** The name of the remove button. Default: "Remove <label>". */
  removeLabel?: string
  /** Props of the remove button, for example a ref to move focus to it. */
  removeButtonProps?: Omit<ComponentPropsWithRef<'button'>, 'type' | 'onClick' | 'children'>
  className?: string
}>

function RemoveIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path
        d="M3.5 3.5l7 7M10.5 3.5l-7 7"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

/**
 * An active filter above the results: the chip outline with the filter name
 * and a separate remove button, in one named group. The label is text, not a
 * control; only the remove button takes focus.
 */
export function FilterChip({
  label,
  onRemove,
  removeLabel = `Remove ${label}`,
  removeButtonProps,
  className,
}: FilterChipProps) {
  return (
    <span role="group" aria-label={label} className={joinClassNames(styles.chip, className)}>
      <span className={styles.label}>{label}</span>
      <button {...removeButtonProps} type="button" className={styles.remove} onClick={onRemove}>
        <RemoveIcon />
        <span className={styles.removeLabel}>{removeLabel}</span>
      </button>
    </span>
  )
}
