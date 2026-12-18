import type { ReactNode } from 'react'

import { PageFrame } from './PageFrame'
import { PageHeading } from './PageHeading'

type SimplePageProps = Readonly<
  {
    name: string
    /** The header content of the page, given by the route. */
    header?: ReactNode
    /** The footer content of the page, given by the route. */
    footer?: ReactNode
  } & (
    | {
        /** Content that is centred with the heading, as one block. */
        children?: ReactNode
        slot?: never
      }
    | {
        children?: never
        /**
         * Content below the heading that never moves it, such as a part that
         * the browser shows after a check: the heading stays centred.
         */
        slot: ReactNode
      }
  )
>

/**
 * A page with the frame and one level-one heading that names it.
 */
export function SimplePage({ name, header, footer, children, slot }: SimplePageProps) {
  return (
    <PageFrame centerContent centerSlot={slot} header={header} footer={footer}>
      <PageHeading>{name}</PageHeading>
      {children}
    </PageFrame>
  )
}
