import { createElement, type ComponentPropsWithoutRef } from 'react'

import type { FooterHeadingLevel } from '../utils/headings'

export type FooterHeadingProps = ComponentPropsWithoutRef<'h2'> &
  Readonly<{ level: FooterHeadingLevel }>

/**
 * A footer column heading at the given level: 2 on a page, deeper in the
 * gallery.
 */
export function FooterHeading({ level, ...headingProps }: FooterHeadingProps) {
  return createElement(`h${level}`, headingProps)
}
