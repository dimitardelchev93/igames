import { joinClassNames } from '@/utils/classNames'

import styles from './Badge.module.scss'

export const badgeMaxCount = 99

export type BadgeProps = Readonly<{
  /** A whole number. A count of 0 or less shows no badge. */
  count: number
  /**
   * The name of the count for a badge that stands alone, for example
   * "3 unread messages". Leave it out when the control around the badge
   * already says the count, as IconButton does.
   */
  label?: string
  className?: string
}>

/**
 * The text that a badge shows: the count, or "99+" above the maximum.
 */
export function formatBadgeCount(count: number): string {
  return count > badgeMaxCount ? `${badgeMaxCount}+` : String(count)
}

/**
 * A small violet count. It shows nothing for a count of 0 or less. The
 * visible number is hidden from screen readers: they read the label of the
 * badge, or the name of the control around it.
 */
export function Badge({ count, label, className }: BadgeProps) {
  if (!Number.isFinite(count) || count <= 0) {
    return null
  }
  return (
    <span className={joinClassNames(styles.badge, className)}>
      <span aria-hidden="true">{formatBadgeCount(count)}</span>
      {label ? <span className={styles.label}>{label}</span> : null}
    </span>
  )
}
