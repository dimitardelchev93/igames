/**
 * The overflow of a rail track at each edge: whether a part of an item is
 * beyond the start or the end of the visible row. It is measured on the
 * items, not on the scroll position, so empty padding at an edge never counts
 * as overflow, and a difference smaller than the tolerance (a fraction of a
 * pixel from rounding, or WebKit's whole-pixel scroll positions) does not
 * count either.
 */
import { itemsOf } from './railGeometry'

/** An item must be beyond an edge by more than this to count as overflow. */
export const overflowTolerance = 1

export type RailOverflow = Readonly<{ start: boolean; end: boolean }>

/** The markup attribute of the rail that names the edges with overflow. */
export const overflowAttribute = 'data-overflow'

/** The state of the server HTML, before any measurement: the row starts at its start. */
export const initialOverflow: RailOverflow = { start: false, end: true }

export function overflowOf(track: HTMLElement): RailOverflow {
  const items = itemsOf(track)
  const first = items[0]
  const last = items.at(-1)
  if (!first || !last) return { start: false, end: false }
  const rowStart = track.getBoundingClientRect().left + track.clientLeft
  const rowEnd = rowStart + track.clientWidth
  return {
    start: first.getBoundingClientRect().left < rowStart - overflowTolerance,
    end: last.getBoundingClientRect().right > rowEnd + overflowTolerance,
  }
}

/** The attribute value: the names of the edges with overflow, for a `~=` selector. */
export function overflowValueOf({ start, end }: RailOverflow): string {
  return [start ? 'start' : '', end ? 'end' : ''].filter(Boolean).join(' ')
}
