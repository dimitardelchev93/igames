import type { ReactNode } from 'react'

import { joinClassNames } from '@/utils/classNames'

import styles from './Notice.module.scss'

/**
 * info: a neutral message, for example a destination that is not available
 * or a saved game. It uses role="status", so screen readers say it politely.
 * error: an action failed. It uses role="alert" and is said at once.
 */
export type NoticeTone = 'info' | 'error'

export type NoticeProps = Readonly<{
  tone: NoticeTone
  /** A short first line in bold. */
  title?: string
  children: ReactNode
  className?: string
}>

function NoticeIcon({ tone }: { tone: NoticeTone }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="8.25" stroke="currentColor" strokeWidth="1.5" />
      {tone === 'error' ? (
        <path
          d="M10 5.5v5.25M10 13.75v.5"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M10 9v5.25M10 5.75v.5"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
      )}
    </svg>
  )
}

/**
 * A short message in the flow of the page. It stays until the page removes
 * it: no time-out. Render it into a container that is already on the page,
 * so that screen readers notice the new text.
 */
export function Notice({ tone, title, children, className }: NoticeProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={joinClassNames(styles.notice, styles[tone], className)}
    >
      <span className={styles.icon}>
        <NoticeIcon tone={tone} />
      </span>
      <div className={styles.text}>
        {title ? <p className={styles.title}>{title}</p> : null}
        <div>{children}</div>
      </div>
    </div>
  )
}
