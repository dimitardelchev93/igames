import { PageHeading } from '@/components/layout/PageHeading'
import { catalogueHeadingId } from '@/config/landmarks'

type GamesHeadingProps = Readonly<{
  /** The page name in the page language, from `common.pageNames.games`. */
  children: string
}>

export function GamesHeading({ children }: GamesHeadingProps) {
  return <PageHeading id={catalogueHeadingId}>{children}</PageHeading>
}
