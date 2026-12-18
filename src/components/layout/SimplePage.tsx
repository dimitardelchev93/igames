import type { ReactNode } from 'react'

import { PageFrame } from './PageFrame'
import { PageHeading } from './PageHeading'

type SimplePageProps = Readonly<{
  name: string
  /** The footer content of the page, given by the route. */
  footer?: ReactNode
  children?: ReactNode
}>

/**
 * A page with the frame and one level-one heading that names it.
 */
export function SimplePage({ name, footer, children }: SimplePageProps) {
  return (
    <PageFrame centerContent footer={footer}>
      <PageHeading>{name}</PageHeading>
      {children}
    </PageFrame>
  )
}
