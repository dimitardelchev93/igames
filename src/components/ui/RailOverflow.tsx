'use client'

import { useEffect, useRef } from 'react'

import { overflowAttribute, overflowOf, overflowValueOf } from './railOverflow'

/**
 * The client part of a rail with overflow fades. It names the edges where a
 * part of an item is beyond the visible row in the rail's `data-overflow`
 * attribute, and the rail's style shows the fade of each named edge. It
 * measures after the first render, after each scroll (also from a drag or a
 * keyboard focus), when the track or an item changes size, and when the items
 * change. It renders one hidden anchor next to the track and changes nothing
 * else.
 */
export function RailOverflow() {
  const anchorRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const anchor = anchorRef.current
    const rail = anchor?.closest<HTMLElement>(`[${overflowAttribute}]`)
    const track = anchor?.parentElement?.querySelector<HTMLElement>(':scope > ul')
    if (!rail || !track) return undefined

    let frame = 0
    const measure = () => {
      frame = 0
      const value = overflowValueOf(overflowOf(track))
      if (rail.getAttribute(overflowAttribute) !== value)
        rail.setAttribute(overflowAttribute, value)
    }
    const measureNextFrame = () => {
      if (frame === 0) frame = requestAnimationFrame(measure)
    }

    const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure)
    const observeSizes = () => {
      if (!resize) return
      resize.disconnect()
      resize.observe(track)
      for (const item of Array.from(track.children)) resize.observe(item)
    }
    const content = new MutationObserver(() => {
      observeSizes()
      measure()
    })

    measure()
    observeSizes()
    content.observe(track, { childList: true })
    track.addEventListener('scroll', measureNextFrame, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      track.removeEventListener('scroll', measureNextFrame)
      content.disconnect()
      resize?.disconnect()
    }
  }, [])

  return <span ref={anchorRef} hidden />
}
