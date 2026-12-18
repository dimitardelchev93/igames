import { joinClassNames } from '@/utils/classNames'

import styles from './Avatar.module.scss'

export type AvatarProps = Readonly<{
  /**
   * One to three letters, for example "AP". Without initials the avatar
   * shows the placeholder figure in the same size.
   */
  initials?: string
  /**
   * The name of an avatar that stands alone. Leave it out when the control
   * around it carries the name, as the account button does.
   */
  label?: string
  className?: string
}>

function PlaceholderFigure() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className={styles.figure}>
      <circle cx="10" cy="7" r="3.25" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M4 16.5c.8-2.9 3.2-4.5 6-4.5s5.2 1.6 6 4.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

/**
 * The 40 px account circle: initials on the light surface, or a placeholder
 * figure of the same size before the initials are known.
 */
export function Avatar({ initials, label, className }: AvatarProps) {
  const text = initials?.trim().slice(0, 3).toUpperCase()
  const naming = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true }
  return (
    <span
      {...naming}
      className={joinClassNames(styles.avatar, text ? null : styles.placeholder, className)}
    >
      {text ? text : <PlaceholderFigure />}
    </span>
  )
}
