import type { ReactNode } from 'react'

import { PageFrame } from './PageFrame'
import { PageHeading } from './PageHeading'

type SimplePageProps = Readonly<{
  name: string
  /** The header content of the page, given by the route. */
  header?: ReactNode
  /** The footer content of the page, given by the route. */
  footer?: ReactNode
  children?: ReactNode
}>

/**
 * A page with the frame and one level-one heading that names it.
 */
export function SimplePage({ name, header, footer, children }: SimplePageProps) {
  return (
    <PageFrame centerContent header={header} footer={footer}>
      <PageHeading>{name}</PageHeading>
      {children}
    </PageFrame>
  )
}
