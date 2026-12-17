/**
 * The parts of the site that the width sweep checks. A section task adds its
 * section with one line: a name, the path that shows it and a selector for its
 * root element. The sweep checks the whole document at each width and every
 * element below the root.
 */
export type SweepTarget = Readonly<{ name: string; path: string; rootSelector: string }>

export const widthSweepTargets: readonly SweepTarget[] = [
  { name: 'Games page', path: '/', rootSelector: 'body' },
  { name: 'Not found page', path: '/missing-page', rootSelector: 'body' },
]
