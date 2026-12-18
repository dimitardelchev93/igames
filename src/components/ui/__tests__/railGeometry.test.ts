import { currentSlideOf, distanceToClear, maxScrollOf, slideTargetsOf } from '../railGeometry'

type TrackShape = Readonly<{
  clientWidth: number
  scrollWidth: number
  scrollLeft?: number
  /** The left edge of each item in the window, at the current scroll position. */
  itemLefts: readonly number[]
  trackLeft?: number
  scrollPaddingStart?: string
  scrollPaddingEnd?: string
  paddingStart?: string
  /** The width of each item; 0 when a case does not need it. */
  itemWidth?: number
}>

function trackWith({
  clientWidth,
  scrollWidth,
  scrollLeft = 0,
  itemLefts,
  trackLeft = 0,
  scrollPaddingStart = '0px',
  scrollPaddingEnd = '0px',
  paddingStart = '0px',
  itemWidth = 0,
}: TrackShape): HTMLElement {
  const track = document.createElement('ul')
  track.style.scrollPaddingInlineStart = scrollPaddingStart
  track.style.scrollPaddingInlineEnd = scrollPaddingEnd
  track.style.paddingInlineStart = paddingStart
  Object.defineProperty(track, 'clientWidth', { configurable: true, value: clientWidth })
  Object.defineProperty(track, 'scrollWidth', { configurable: true, value: scrollWidth })
  track.scrollLeft = scrollLeft
  track.getBoundingClientRect = () =>
    ({ left: trackLeft, right: trackLeft + clientWidth }) as DOMRect
  for (const left of itemLefts) {
    const item = document.createElement('li')
    item.getBoundingClientRect = () =>
      ({ left, right: left + itemWidth, width: itemWidth }) as DOMRect
    track.append(item)
  }
  return track
}

/** The promotion rail at 1600 px: four 512 px slides in 1600 px, so the largest scroll is 624 px. */
const promotionsAt1600 = {
  clientWidth: 1600,
  scrollWidth: 2224,
  itemLefts: [0, 512, 1024, 1536],
}

describe('rail geometry', () => {
  it('gives the largest scroll position in whole pixels and never below 0', () => {
    expect(maxScrollOf(trackWith(promotionsAt1600))).toBe(624)
    expect(maxScrollOf(trackWith({ clientWidth: 400, scrollWidth: 400.4, itemLefts: [] }))).toBe(0)
    expect(maxScrollOf(trackWith({ clientWidth: 400, scrollWidth: 300, itemLefts: [] }))).toBe(0)
  })

  it('spreads the targets in proportion when the end items cannot reach the start', () => {
    expect(slideTargetsOf(trackWith(promotionsAt1600))).toEqual([0, 208, 416, 624])
  })

  it('keeps the item starts, clamped to the range, for a snapping rail', () => {
    expect(slideTargetsOf(trackWith(promotionsAt1600), false)).toEqual([0, 512, 624, 624])
  })

  it('keeps the item starts when the last item can reach the start', () => {
    const article = trackWith({ clientWidth: 400, scrollWidth: 1200, itemLefts: [0, 400, 800] })

    expect(slideTargetsOf(article)).toEqual([0, 400, 800])
  })

  it('starts the targets at 0 when the scroll padding equals the start padding of a rail with no fade', () => {
    const promotionsFromTheColumn = trackWith({
      clientWidth: 1600,
      scrollWidth: 2208,
      scrollPaddingStart: '160px',
      itemLefts: [160, 672, 1184, 1696],
    })

    expect(slideTargetsOf(promotionsFromTheColumn)).toEqual([0, 203, 405, 608])
  })

  it('reads a scroll padding that the browser reports unresolved from the padding of its side', () => {
    const promotionsFromTheColumn = trackWith({
      clientWidth: 1600,
      scrollWidth: 2208,
      scrollPaddingStart: 'max(32px, 50% - 640px)',
      paddingStart: '160px',
      itemLefts: [160, 672, 1184, 1696],
    })

    expect(slideTargetsOf(promotionsFromTheColumn)).toEqual([0, 203, 405, 608])
  })

  it('measures the targets from the scroll position, the track edge and the scroll padding, in whole pixels', () => {
    const scrolled = trackWith({
      clientWidth: 400,
      scrollWidth: 1300,
      scrollLeft: 300,
      trackLeft: 20,
      scrollPaddingStart: '16px',
      itemLefts: [-264, 36.4, 336.6],
    })

    expect(slideTargetsOf(scrolled)).toEqual([0, 300, 601])
  })

  it('aligns an item wider than the clear space at the start, from either side', () => {
    const providersAt280 = {
      clientWidth: 222,
      scrollWidth: 900,
      scrollPaddingStart: '59px',
      scrollPaddingEnd: '59px',
      itemWidth: 112,
    }
    const hiddenAtTheEnd = trackWith({ ...providersAt280, itemLefts: [120.5] })
    const hiddenAtTheStart = trackWith({ ...providersAt280, itemLefts: [20.5] })
    const items = (track: HTMLElement) => track.children[0] as HTMLElement

    expect(distanceToClear(hiddenAtTheEnd, items(hiddenAtTheEnd))).toBe(61)
    expect(distanceToClear(hiddenAtTheStart, items(hiddenAtTheStart))).toBe(-39)
  })

  it('brings an item that fits clear of the fade it is under', () => {
    const track = trackWith({
      clientWidth: 400,
      scrollWidth: 900,
      scrollPaddingStart: '59px',
      scrollPaddingEnd: '59px',
      itemWidth: 100,
      itemLefts: [280.5],
    })

    expect(distanceToClear(track, track.children[0] as HTMLElement)).toBe(40)
  })

  it('makes the slide with the nearest target current', () => {
    const targets = [0, 208, 416, 624]

    expect(currentSlideOf(targets, 0)).toBe(0)
    expect(currentSlideOf(targets, 103)).toBe(0)
    expect(currentSlideOf(targets, 105)).toBe(1)
    expect(currentSlideOf(targets, 624)).toBe(3)
    expect(currentSlideOf(targets, 623.5)).toBe(3)
    expect(currentSlideOf([], 100)).toBe(0)
  })

  it('makes the last of equal targets current unless a press picked one of them there', () => {
    const targets = [0, 512, 624, 624]

    expect(currentSlideOf(targets, 624)).toBe(3)
    expect(currentSlideOf(targets, 624, 2)).toBe(2)
    expect(currentSlideOf(targets, 623, 2)).toBe(2)
    expect(currentSlideOf(targets, 600, 2)).toBe(3)
    expect(currentSlideOf(targets, 512, 2)).toBe(1)
  })
})
