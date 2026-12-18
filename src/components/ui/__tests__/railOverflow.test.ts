import { distanceToClear } from '../railGeometry'
import { overflowOf, overflowValueOf } from '../railOverflow'

type ItemBox = Readonly<{ left: number; width: number }>

/** A track at the left of the window with 3.2 px of padding, like the providers rail. */
function trackWith(clientWidth: number, items: readonly ItemBox[], trackLeft = 0): HTMLElement {
  const track = document.createElement('ul')
  Object.defineProperty(track, 'clientWidth', { configurable: true, value: clientWidth })
  Object.defineProperty(track, 'clientLeft', { configurable: true, value: 0 })
  track.getBoundingClientRect = () =>
    ({ left: trackLeft, right: trackLeft + clientWidth }) as DOMRect
  for (const { left, width } of items) {
    const item = document.createElement('li')
    item.getBoundingClientRect = () => ({ left, right: left + width, width }) as DOMRect
    track.append(item)
  }
  return track
}

/** Tiles of 112 px with a pitch of 126.4 px, from a scroll position. */
function tilesAt(scrollLeft: number, count: number): ItemBox[] {
  return Array.from({ length: count }, (_, index) => ({
    left: 3.2 + index * 126.4 - scrollLeft,
    width: 112,
  }))
}

describe('rail overflow', () => {
  it('shows the end only at the start, both in the middle and the start only at the end', () => {
    const largest = 2267.2 - 1187

    expect(overflowOf(trackWith(1187, tilesAt(0, 18)))).toEqual({ start: false, end: true })
    expect(overflowOf(trackWith(1187, tilesAt(500, 18)))).toEqual({ start: true, end: true })
    expect(overflowOf(trackWith(1187, tilesAt(largest, 18)))).toEqual({ start: true, end: false })
  })

  it('shows no edge when all items fit, and none for a rail with no items', () => {
    expect(overflowOf(trackWith(1187, tilesAt(0, 9)))).toEqual({ start: false, end: false })
    expect(overflowOf(trackWith(1187, []))).toEqual({ start: false, end: false })
  })

  it('ignores the empty padding at an edge, and an item beyond it by the tolerance or less', () => {
    expect(overflowOf(trackWith(1187, tilesAt(3, 18))).start).toBe(false)
    expect(overflowOf(trackWith(1187, tilesAt(4.1, 18))).start).toBe(false)
    expect(overflowOf(trackWith(1187, tilesAt(4.3, 18))).start).toBe(true)
    const largest = 2267.2 - 1187
    expect(overflowOf(trackWith(1187, tilesAt(largest - 4.1, 18))).end).toBe(false)
    expect(overflowOf(trackWith(1187, tilesAt(largest - 4.3, 18))).end).toBe(true)
  })

  it('measures from the track edge in the window, not from 0', () => {
    expect(overflowOf(trackWith(1187, tilesAt(0, 18).map(shiftBy(206)), 206))).toEqual({
      start: false,
      end: true,
    })
  })

  it('names the edges for a `~=` selector', () => {
    expect(overflowValueOf({ start: false, end: true })).toBe('end')
    expect(overflowValueOf({ start: true, end: true })).toBe('start end')
    expect(overflowValueOf({ start: true, end: false })).toBe('start')
    expect(overflowValueOf({ start: false, end: false })).toBe('')
  })
})

function shiftBy(distance: number) {
  return ({ left, width }: ItemBox): ItemBox => ({ left: left + distance, width })
}

describe('the focus check of a rail with overflow fades', () => {
  /** The providers row at a 280 px window: 222 px, so two 59 px fades leave 104 px for a 112 px tile. */
  function narrowTrackWith(itemLeft: number) {
    const track = trackWith(222, [{ left: itemLeft, width: 112 }])
    track.style.scrollPaddingInlineStart = '59px'
    track.style.scrollPaddingInlineEnd = '59px'
    const item = track.firstElementChild
    if (!(item instanceof HTMLElement)) throw new Error('The track has no item')
    return { track, item }
  }

  it('aligns a tile wider than the clear space at the start, so it is not moved back and forth', () => {
    const fromEnd = narrowTrackWith(150)
    expect(distanceToClear(fromEnd.track, fromEnd.item)).toBe(91)

    const fromStart = narrowTrackWith(-20)
    expect(distanceToClear(fromStart.track, fromStart.item)).toBe(-79)

    for (const left of [59, 59.4, 59.9]) {
      const aligned = narrowTrackWith(left)
      expect(distanceToClear(aligned.track, aligned.item)).toBe(0)
    }
  })
})
