'use client'

import { useEffect } from 'react'

import { scrollLockAttribute } from '@/components/ui/scrollLock'

type ReadingPlace = Readonly<{ element: Element; offset: number }>

/**
 * The horizontal points, as parts of the window width, where the reader's
 * place is looked for. A point can fall in a gap of the grid and find only
 * its container, so the smallest element found wins.
 */
const samplePoints = [0.5, 0.25, 0.75, 0.1, 0.9] as const

/** A move this small is rounding, and the place counts as kept. */
const placeTolerance = 1

/**
 * The smallest element at the top edge of the window and its distance from
 * that edge. Null at the top of the page, where a resize keeps the place by
 * itself.
 */
function readReadingPlace(): ReadingPlace | null {
  if (window.scrollY <= 0) return null
  let place: ReadingPlace | null = null
  let smallestHeight = Number.POSITIVE_INFINITY
  for (const point of samplePoints) {
    const element = document.elementFromPoint(window.innerWidth * point, 1)
    if (!element || element === document.documentElement || element === document.body) continue
    const box = element.getBoundingClientRect()
    if (box.height > 0 && box.height < smallestHeight) {
      smallestHeight = box.height
      place = { element, offset: box.top }
    }
  }
  return place
}

/** A dialog or the menu drawer owns the page scroll while it holds the lock. */
function isPageScrollLocked(): boolean {
  return document.documentElement.hasAttribute(scrollLockAttribute)
}

/**
 * Keeps the reader's place when a window resize changes the page height. The
 * element that was at the top of the window stays at the same distance from
 * it. Chromium and Firefox do this with scroll anchoring; WebKit anchors at a
 * change of content but not at a resize, and it still reports support for
 * `overflow-anchor`, so no feature test can find the gap. The hook therefore
 * runs in each engine and moves the page only when the element has moved.
 *
 * Each scroll only records the place again, at most once for each animation
 * frame and not while the document is hidden, so a scroll that the visitor
 * makes is never undone. The page moves only at a resize, at once and with
 * no smooth scrolling, and never at the top of the page or while a dialog
 * holds the scroll lock. A rail scrolls its own row, which is not a page
 * scroll, so the hook never sees it. Two other causes of a resize do no harm:
 * a phone browser that shows or hides its address bar changes only the
 * window height, so the element does not move and the hook does nothing; a
 * zoom step changes the window width in CSS pixels, and the reader keeps the
 * place as at any other width.
 *
 * `useFilterPresentation` calls it because the change of the filter layout at
 * the filter breakpoints, which that hook follows, is what reflows the page.
 */
export function useReadingPlaceAcrossResize() {
  useEffect(() => {
    let place = readReadingPlace()
    let frame = 0

    function recordPlace() {
      cancelAnimationFrame(frame)
      if (document.hidden || isPageScrollLocked()) return
      frame = requestAnimationFrame(() => {
        place = readReadingPlace()
      })
    }

    function keepPlace() {
      if (!place || !place.element.isConnected || isPageScrollLocked()) return
      const box = place.element.getBoundingClientRect()
      if (box.height === 0) return
      const distance = Math.round(box.top - place.offset)
      if (Math.abs(distance) > placeTolerance) {
        window.scrollTo({ top: window.scrollY + distance, behavior: 'instant' })
      }
    }

    window.addEventListener('scroll', recordPlace, { passive: true })
    window.addEventListener('resize', keepPlace)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', recordPlace)
      window.removeEventListener('resize', keepPlace)
    }
  }, [])
}
