import type { ComponentPropsWithRef, ReactNode } from 'react'

import { joinClassNames } from '@/utils/classNames'

import { Badge } from './Badge'
import styles from './IconButton.module.scss'

/**
 * quiet: the outlined header actions (wheel, gift, bell), 40 px.
 * rail: the filled rail control (category forward control), 36 px.
 * plain: an icon with no box (phone menu), on a 40 px target.
 */
export type IconButtonVariant = 'quiet' | 'rail' | 'plain'

export type IconButtonProps = Omit<ComponentPropsWithRef<'button'>, 'children' | 'aria-label'> &
  Readonly<{
    /**
     * The accessible name. It is required, because the icon carries no
     * text. When a badge shows a count, the label says it too, for example
     * "Rewards, 2 new".
     */
    label: string
    variant: IconButtonVariant
    /** The icon. It is decorative: the label names the control. */
    children: ReactNode
    /**
     * A visible count. Screen readers get it from the label. A count of 0 or
     * no value shows no badge; above 99 the badge shows "99+".
     */
    badge?: number
  }>

export function IconButton({
  label,
  variant,
  children,
  badge,
  className,
  type = 'button',
  ...buttonProps
}: IconButtonProps) {
  return (
    <button
      {...buttonProps}
      type={type}
      className={joinClassNames(styles.button, styles[variant], className)}
    >
      <span className={styles.icon} aria-hidden="true">
        {children}
      </span>
      <span className={styles.label}>{label}</span>
      {badge === undefined ? null : <Badge count={badge} className={styles.badge} />}
    </button>
  )
}
