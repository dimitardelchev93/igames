import type { Route } from 'next'
import Link from 'next/link'
import type { ComponentPropsWithRef, ReactNode } from 'react'

import { joinClassNames } from '@/utils/classNames'

import styles from './NavLink.module.scss'

/**
 * header: the row of the desktop header, 24 px high.
 * menu: a row of the phone menu, at least 44 px high and full width.
 */
export type NavLinkPlacement = 'header' | 'menu'

export type NavLinkProps = Omit<ComponentPropsWithRef<typeof Link>, 'href' | 'children'> &
  Readonly<{
    href: Route
    placement: NavLinkPlacement
    /** The link of the current page: it shows the dot and has aria-current. */
    current?: boolean
    children: ReactNode
  }>

/**
 * A link of the primary navigation. Every link keeps the space of the dot,
 * so the labels do not move when the current page changes.
 */
export function NavLink({
  href,
  placement,
  current = false,
  children,
  className,
  ...linkProps
}: NavLinkProps) {
  return (
    <Link
      {...linkProps}
      href={href}
      aria-current={current ? 'page' : undefined}
      className={joinClassNames(styles.link, styles[placement], className)}
    >
      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.label}>{children}</span>
    </Link>
  )
}
