'use client'

import { useEffect, useRef, useState, type MouseEvent } from 'react'

import chevronRight from '@/assets/icons/chevron-right.svg'

import { IconButton } from './IconButton'
import styles from './Rail.module.scss'

export type RailControlLabels = Readonly<{ previous: string; next: string }>

type Reach = Readonly<{ back: boolean; forward: boolean }>

/** The scroll position may stop a fraction of a pixel short of its end. */
const endTolerance = 1

/**
 * A browser can run its own focus scroll after the rail's correction, or
 * report the scroll position late (WebKit on a touch screen does both). So
 * for a short time after a focus the rail checks the item again each time
 * the scrolling settles.
 */
const focusSettleDelay = 100
const focusSettleWindow = 800

function trackOf(anchor: HTMLElement | null): HTMLElement | null {
  return anchor?.parentElement?.querySelector<HTMLElement>(':scope > ul') ?? null
}

function reachOf(track: HTMLElement): Reach {
  return {
    back: track.scrollLeft > endTolerance,
    forward: track.scrollLeft + track.clientWidth < track.scrollWidth - endTolerance,
  }
}

function scrollPaddingOf(track: HTMLElement): Readonly<{ start: number; end: number }> {
  const style = getComputedStyle(track)
  return {
    start: Number.parseFloat(style.scrollPaddingInlineStart) || 0,
    end: Number.parseFloat(style.scrollPaddingInlineEnd) || 0,
  }
}

/**
 * One step: the visible width less the part under the end fade, so the item
 * under the fade becomes the first fully visible one.
 */
function stepOf(track: HTMLElement): number {
  return Math.max(track.clientWidth - scrollPaddingOf(track).end, track.clientWidth / 2)
}

/**
 * A step glides only when the motion preference allows it. Focus moves are
 * never smooth, so a fast run of Tab presses cannot leave an item under the
 * fade.
 */
function prefersLessMotion(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/**
 * Moves the track at once by setting its position. This needs no scroll
 * behaviour value, so each engine does the same: on a phone screen, WebKit
 * left a focused item under the fade with `behavior: 'instant'`.
 */
function jumpBy(track: HTMLElement, distance: number) {
  track.scrollLeft += distance
}

/**
 * The distance that brings an item clear of the fades: negative to move it
 * toward the end, positive toward the start, 0 when it is already clear. A
 * browser scrolls a focused item into view only when it is hidden enough, and
 * not every browser counts the scroll padding, so the rail checks it itself.
 * The distance is rounded away from 0 to whole pixels: WebKit keeps a scroll
 * position in whole pixels, so a fraction would leave the item part under the
 * fade, and each check would ask again for the same fraction.
 */
export function distanceToClear(track: HTMLElement, item: HTMLElement): number {
  const trackBox = track.getBoundingClientRect()
  const itemBox = item.getBoundingClientRect()
  const padding = scrollPaddingOf(track)
  const start = trackBox.left + padding.start
  const end = trackBox.right - padding.end
  if (itemBox.left < start) return Math.floor(itemBox.left - start)
  if (itemBox.right > end) return Math.ceil(itemBox.right - end)
  return 0
}

function keepFocusWhereItIs(event: MouseEvent<HTMLButtonElement>) {
  event.preventDefault()
}

/**
 * The client part of a rail. It keeps a focused item clear of the fades, and
 * with labels it shows the previous and next step controls for a mouse or
 * another fine pointer. Each control shows only when the rail can move that
 * way. Keyboard and screen reader users reach each item directly, so the
 * controls are out of the tab order and hidden from assistive technology.
 */
export function RailBehaviour({ controls }: Readonly<{ controls?: RailControlLabels }>) {
  const anchorRef = useRef<HTMLDivElement>(null)
  const [reach, setReach] = useState<Reach>({ back: false, forward: false })

  useEffect(() => {
    const track = trackOf(anchorRef.current)
    if (!track) return undefined
    const update = () => setReach(reachOf(track))
    const keepFocusClear = (event: FocusEvent) => {
      const item = event.target instanceof Element ? event.target.closest('li') : null
      if (!item || item.parentElement !== track) return
      const correct = () => {
        if (!item.contains(document.activeElement)) return
        const distance = distanceToClear(track, item)
        if (distance !== 0) jumpBy(track, distance)
      }
      let settleTimer = window.setTimeout(correct, focusSettleDelay)
      const correctWhenSettled = () => {
        window.clearTimeout(settleTimer)
        settleTimer = window.setTimeout(correct, focusSettleDelay)
      }
      track.addEventListener('scroll', correctWhenSettled, { passive: true })
      window.setTimeout(
        () => track.removeEventListener('scroll', correctWhenSettled),
        focusSettleWindow,
      )
      requestAnimationFrame(correct)
    }
    update()
    track.addEventListener('scroll', update, { passive: true })
    track.addEventListener('focusin', keepFocusClear)
    const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(update)
    resize?.observe(track)
    return () => {
      track.removeEventListener('scroll', update)
      track.removeEventListener('focusin', keepFocusClear)
      resize?.disconnect()
    }
  }, [])

  function stepBy(direction: -1 | 1) {
    const track = trackOf(anchorRef.current)
    if (!track) return
    const distance = direction * stepOf(track)
    if (prefersLessMotion()) jumpBy(track, distance)
    else track.scrollBy({ left: distance, behavior: 'smooth' })
  }

  if (!controls) return <div ref={anchorRef} hidden />

  const chevron = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={chevronRight.src} width={chevronRight.width} height={chevronRight.height} alt="" />
  )

  return (
    <div ref={anchorRef} className={styles.controls} aria-hidden="true">
      <IconButton
        variant="rail"
        label={controls.previous}
        className={styles.previous}
        hidden={!reach.back}
        tabIndex={-1}
        onMouseDown={keepFocusWhereItIs}
        onClick={() => stepBy(-1)}
      >
        {chevron}
      </IconButton>
      <IconButton
        variant="rail"
        label={controls.next}
        className={styles.next}
        hidden={!reach.forward}
        tabIndex={-1}
        onMouseDown={keepFocusWhereItIs}
        onClick={() => stepBy(1)}
      >
        {chevron}
      </IconButton>
    </div>
  )
}
