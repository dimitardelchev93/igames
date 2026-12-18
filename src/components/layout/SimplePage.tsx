import type { ReactNode } from 'react'

import { PageFrame } from './PageFrame'
import { PageHeading } from './PageHeading'

type SimplePageProps = Readonly<{ name: string; children?: ReactNode }>

/**
 * A page with the frame and one level-one heading that names it.
 */
export function SimplePage({ name, children }: SimplePageProps) {
  return (
    <PageFrame centerContent>
      <PageHeading>{name}</PageHeading>
      {children}
    </PageFrame>
  )
}
