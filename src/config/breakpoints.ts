/**
 * The real breakpoints of the page, for the browser tests. The styles read the
 * same list from `src/sass/_breakpoints.scss`; a unit test fails when the two
 * lists differ in a name, width, query type, container or provisional flag.
 */
export type MediaBreakpoint = Readonly<{
  name: string
  width: number
  query: 'media'
  provisional: boolean
}>

export type ContainerBreakpoint = Readonly<{
  name: string
  width: number
  query: 'container'
  container: string
  provisional: boolean
}>

export type Breakpoint = MediaBreakpoint | ContainerBreakpoint

export const contentContainerName = 'content'

export const breakpoints = [
  { name: 'header-compact-actions', width: 600, query: 'media', provisional: true },
  { name: 'filters-drawer', width: 600, query: 'media', provisional: true },
  { name: 'header-full', width: 1100, query: 'media', provisional: true },
  {
    name: 'grid-4-columns',
    width: 560,
    query: 'container',
    container: 'game-grid',
    provisional: true,
  },
  {
    name: 'grid-5-columns',
    width: 900,
    query: 'container',
    container: 'game-grid',
    provisional: true,
  },
  {
    name: 'filters-sidebar',
    width: 980,
    query: 'container',
    container: contentContainerName,
    provisional: true,
  },
] as const satisfies readonly Breakpoint[]
