import type { Route } from 'next'
import Link from 'next/link'

import wordmark from '../wordmark/wordmark.png'
import styles from './HeaderWordmark.module.scss'

type HeaderWordmarkProps = Readonly<{ href: Route; label: string }>

/**
 * The red wordmark, a link to the home page. The picture is three times its
 * 76 by 35 px box, so it stays sharp on a dense screen; its text alternative
 * is the name of the link.
 */
export function HeaderWordmark({ href, label }: HeaderWordmarkProps) {
  return (
    <Link href={href} className={styles.link}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={wordmark.src}
        width={wordmark.width}
        height={wordmark.height}
        alt={label}
        className={styles.image}
      />
    </Link>
  )
}
