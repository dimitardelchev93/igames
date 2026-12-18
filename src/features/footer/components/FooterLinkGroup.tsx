import type { Route } from 'next'
import Link from 'next/link'
import { useId } from 'react'

import { regionNameProps, type FooterHeadingLevel } from '../utils/headings'
import { FooterHeading } from './FooterHeading'
import styles from './FooterLinkGroup.module.scss'

export type FooterLink = Readonly<{ label: string; href: Route }>

export type FooterLinkGroupProps = Readonly<{
  heading: string
  links: readonly FooterLink[]
  headingLevel?: FooterHeadingLevel
  /** Words that tell this copy apart where one page shows several. */
  regionSuffix?: string
}>

/**
 * A column of footer links: a navigation region named by its heading, with
 * the links in a list.
 */
export function FooterLinkGroup({
  heading,
  links,
  headingLevel = 2,
  regionSuffix,
}: FooterLinkGroupProps) {
  const headingId = useId()
  return (
    <nav className={styles.group} {...regionNameProps(headingId, heading, regionSuffix)}>
      <FooterHeading level={headingLevel} id={headingId} className={styles.heading}>
        {heading}
      </FooterHeading>
      <ul className={styles.links}>
        {links.map((link) => (
          <li key={link.label}>
            <Link href={link.href} className={styles.link}>
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
