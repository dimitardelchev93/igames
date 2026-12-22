'use client'

import { useEffect } from 'react'

import { scrollLockAttribute } from '@/components/ui/scrollLock'

type ReadingPlace = Readonly<{ element: Element; offset: number }>

/**
 * The horizontal points, as parts of the window width, where the reader's
 * place is looked for. A point can fall in a gap of the grid and find only
 * its container, so the smallest element found wins.
 */
const horizontalPoints = [0.5, 0.25, 0.75, 0.1, 0.9] as const

/**
 * The vertical points, as parts of the window height, read from the top
 * edge down. The top edge itself is read at one pixel below it.
 */
const verticalPoints = [0, 0.1, 0.25, 0.5] as const

/** A move this small is rounding, and the place counts as kept. */
const placeTolerance = 1

/**
 * After a resize the page can still change for some frames: the filter
 * layout renders again after the media query changes. The place is kept
 * until the layout has been still for this many frames.
 */
const settledAfterFrames = 3

/** The most frames that the place is kept after one resize. */
const settleFrameLimit = 30

/**
 * The smallest element at one height of the window. With `visibleTop` it
 * must start inside the window: a large element whose top is far above the
 * window, such as the whole game grid, grows at a narrower width and would
 * push what the reader sees out of the window.
 */
function smallestElementAt(top: number, visibleTop: boolean): ReadingPlace | null {
  let place: ReadingPlace | null = null
  let smallestHeight = Number.POSITIVE_INFINITY
  for (const point of horizontalPoints) {
    const element = document.elementFromPoint(window.innerWidth * point, top)
    if (!element || element === document.documentElement || element === document.body) continue
    const box = element.getBoundingClientRect()
    if (box.height === 0 || (visibleTop && box.top < 0)) continue
    if (box.height < smallestHeight) {
      smallestHeight = box.height
      place = { element, offset: box.top }
    }
  }
  return place
}

/**
 * The element that holds the reader's place and its distance from the top
 * edge of the window: the first element, from the top edge down, that starts
 * inside the window, else the smallest element at the top edge. Null at the
 * top of the page, where a resize keeps the place by itself.
 */
function readReadingPlace(): ReadingPlace | null {
  if (window.scrollY <= 0) return null
  for (const point of verticalPoints) {
    const place = smallestElementAt(Math.max(1, window.innerHeight * point), true)
    if (place) return place
  }
  return smallestElementAt(1, false)
}

/**
 * The window size as one value. WebKit scrolls the page and lays it out at
 * the new size before it sends the resize event, so a scroll at a size that
 * the resize event has not yet reported keeps the place of the old size.
 */
function readWindowSize(): string {
  return `${window.innerWidth}x${window.innerHeight}`
}

/**
 * The width of the page layout. A pinch zoom on a phone can change
 * `window.innerWidth` with no resize event and no new layout, so only this
 * width tells a resize that reflows the page from one that does not.
 */
function readLayoutWidth(): number {
  return document.documentElement.clientWidth
}

/** A dialog or the menu drawer owns the page scroll while it holds the lock. */
function isPageScrollLocked(): boolean {
  return document.documentElement.hasAttribute(scrollLockAttribute)
}

/**
 * Keeps the reader's place when a window resize changes the page height. The
 * element that holds the place, the first one that starts inside the window,
 * stays at the same distance from the top edge. Scroll anchoring does not do
 * this: Chromium and WebKit can anchor on the whole game grid, which grows at
 * a narrower width and pushes the footer out of the window, and WebKit does
 * not anchor at a resize at all while it reports support for
 * `overflow-anchor`. The hook therefore runs in each engine and moves the
 * page only when the element has moved.
 *
 * Each scroll only records the place again, at most once for each animation
 * frame and not while the document is hidden, so a scroll that the visitor
 * makes is never undone. The page moves only at a resize that changes the
 * width and in the frames after it until the layout is still, at once and
 * with no smooth scrolling, and never at the top of the page or while a
 * dialog holds the scroll lock.
 * A rail scrolls its own row, which is not a page scroll, so the hook never
 * sees it. A resize that keeps the width moves no content above the reader,
 * so the hook only notes the new size, records the place again and never
 * moves the page. A phone browser that hides or shows its bars changes only
 * the window height, often while the visitor scrolls and while the scroll
 * slows down: a restore then would pull the page back to the place of an
 * earlier frame and hold it there. The new record matters when the resize
 * event comes after the scroll has ended, as in WebKit: the scrolls before
 * the event recorded nothing at a size that was not yet reported. A zoom
 * step changes the window width in CSS pixels, and the reader keeps the
 * place as at any other width.
 *
 * `useFilterPresentation` calls it because the change of the filter layout at
 * the filter breakpoints, which that hook follows, is what reflows the page.
 */
export function useReadingPlaceAcrossResize() {
  useEffect(() => {
    let place = readReadingPlace()
    let placeWindowSize = readWindowSize()
    let placeLayoutWidth = readLayoutWidth()
    let recordFrame = 0
    let settleFrame = 0
    let stillFrames = 0
    let framesLeft = 0
    let isSettling = false

    function recordPlace() {
      cancelAnimationFrame(recordFrame)
      if (isSettling || document.hidden || isPageScrollLocked()) return
      recordFrame = requestAnimationFrame(() => {
        if (readWindowSize() !== placeWindowSize) return
        place = readReadingPlace()
      })
    }

    function restorePlace(): boolean {
      if (!place || !place.element.isConnected || isPageScrollLocked()) return false
      const box = place.element.getBoundingClientRect()
      if (box.height === 0) return false
      const distance = Math.round(box.top - place.offset)
      if (Math.abs(distance) <= placeTolerance) return false
      window.scrollTo({ top: window.scrollY + distance, behavior: 'instant' })
      return true
    }

    function followLayout() {
      stillFrames = restorePlace() ? 0 : stillFrames + 1
      framesLeft -= 1
      if (stillFrames >= settledAfterFrames || framesLeft <= 0) {
        isSettling = false
        return
      }
      settleFrame = requestAnimationFrame(followLayout)
    }

    function keepPlace() {
      const widthChanged = readLayoutWidth() !== placeLayoutWidth
      placeWindowSize = readWindowSize()
      placeLayoutWidth = readLayoutWidth()
      if (!widthChanged) {
        recordPlace()
        return
      }
      if (!place) return
      cancelAnimationFrame(recordFrame)
      cancelAnimationFrame(settleFrame)
      restorePlace()
      isSettling = true
      stillFrames = 0
      framesLeft = settleFrameLimit
      settleFrame = requestAnimationFrame(followLayout)
    }

    window.addEventListener('scroll', recordPlace, { passive: true })
    window.addEventListener('resize', keepPlace)
    return () => {
      cancelAnimationFrame(recordFrame)
      cancelAnimationFrame(settleFrame)
      window.removeEventListener('scroll', recordPlace)
      window.removeEventListener('resize', keepPlace)
    }
  }, [])
}
