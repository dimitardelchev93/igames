import { currentSlideOf, maxScrollOf, slideTargetsOf } from '../railGeometry'

type TrackShape = Readonly<{
  clientWidth: number
  scrollWidth: number
  scrollLeft?: number
  /** The left edge of each item in the window, at the current scroll position. */
  itemLefts: readonly number[]
  trackLeft?: number
  scrollPaddingStart?: string
}>

function trackWith({
  clientWidth,
  scrollWidth,
  scrollLeft = 0,
  itemLefts,
  trackLeft = 0,
  scrollPaddingStart = '0px',
}: TrackShape): HTMLElement {
  const track = document.createElement('ul')
  track.style.scrollPaddingInlineStart = scrollPaddingStart
  Object.defineProperty(track, 'clientWidth', { configurable: true, value: clientWidth })
  Object.defineProperty(track, 'scrollWidth', { configurable: true, value: scrollWidth })
  track.scrollLeft = scrollLeft
  track.getBoundingClientRect = () =>
    ({ left: trackLeft, right: trackLeft + clientWidth }) as DOMRect
  for (const left of itemLefts) {
    const item = document.createElement('li')
    item.getBoundingClientRect = () => ({ left }) as DOMRect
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
