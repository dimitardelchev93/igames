'use client'

import {
  useCallback,
  useEffect,
  useMemo,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react'

import chevronRight from '@/assets/icons/chevron-right.svg'
import { joinClassNames } from '@/utils/classNames'

import { CarouselDots, type CarouselDotsTone } from './CarouselDots'
import { IconButton } from './IconButton'
import styles from './Rail.module.scss'
import { currentSlideAttribute } from './railAttributes'
import {
  currentSlideOf,
  distanceToClear,
  itemsOf,
  positionTolerance,
  reachOf,
  slideTargetsOf,
  stepOf,
  type Reach,
} from './railGeometry'
import { autoplayStartDelay } from './railAutoplay'
import { prefersLessMotion } from './railMotion'
import {
  coastingAttribute,
  draggingAttribute,
  useRailDrag,
  type RailDragMotion,
} from './useRailDrag'
import { useRailAutoplay } from './useRailAutoplay'

export type RailControlLabels = Readonly<{ previous: string; next: string }>

/**
 * The dots of a rail: one dot for each item, in order. The labels name the
 * dots, for example "Slide 2 of 4". Every value is serialisable, so a server
 * page can pass it.
 */
export type RailPagination = Readonly<{
  /** The name of the group of dots, for example "Promotions slides". */
  label: string
  slideLabels: readonly string[]
  tone: CarouselDotsTone
  className?: string
}>

/**
 * A browser can run its own focus scroll after the rail's correction, or
 * report the scroll position late (WebKit on a touch screen does both). So
 * for a short time after a focus the rail checks the item again each time
 * the scrolling settles.
 */
const focusSettleDelay = 100
const focusSettleWindow = 800

/** Where a browser has no `scrollend` event, the scrolling has settled after this quiet time. */
const scrollSettleDelay = 100

function trackOf(anchor: HTMLElement | null): HTMLElement | null {
  return anchor?.parentElement?.querySelector<HTMLElement>(':scope > ul') ?? null
}

/**
 * Moves the track at once by setting its position. This needs no scroll
 * behaviour value, so each engine does the same: on a phone screen, WebKit
 * left a focused item under the fade with `behavior: 'instant'`.
 */
function jumpTo(track: HTMLElement, position: number) {
  track.scrollLeft = Math.round(position)
}

/**
 * A move glides only when the motion preference allows it. Focus moves are
 * never smooth, so a fast run of Tab presses cannot leave an item under the
 * fade.
 */
function moveTo(track: HTMLElement, position: number) {
  if (prefersLessMotion()) jumpTo(track, position)
  else track.scrollTo({ left: Math.round(position), behavior: 'smooth' })
}

/** Calls `settled` each time the scrolling of the track comes to rest. */
function onScrollSettled(track: HTMLElement, settled: () => void): () => void {
  if ('onscrollend' in window) {
    track.addEventListener('scrollend', settled)
    return () => track.removeEventListener('scrollend', settled)
  }
  let timer = 0
  const scrolled = () => {
    window.clearTimeout(timer)
    timer = window.setTimeout(settled, scrollSettleDelay)
  }
  track.addEventListener('scroll', scrolled, { passive: true })
  return () => {
    window.clearTimeout(timer)
    track.removeEventListener('scroll', scrolled)
  }
}

function keepFocusWhereItIs(event: MouseEvent<HTMLButtonElement>) {
  event.preventDefault()
}

/** The item of the track that holds the current mark, such as the chip of the current category. */
function currentItemOf(track: HTMLElement): HTMLElement | null {
  const item = track.querySelector('[aria-current]:not([aria-current="false"])')?.closest('li')
  return item?.parentElement === track ? item : null
}

export type RailBehaviourProps = Readonly<{
  controls?: RailControlLabels
  pagination?: RailPagination
  /** The rail snaps each item to its start; positions that the rail sets are slide targets. */
  snap?: boolean
  /** A mouse can drag the track sideways. */
  mouseDrag?: boolean
  /** The item that holds `aria-current` is kept clear of the fades; see `Rail`. */
  keepCurrentClear?: boolean
  /**
   * After a mouse drag a flick coasts on; with pagination or snapping the row
   * glides to a slide target, and with snapping one slide at most.
   */
  dragMomentum?: boolean
  /** The row moves by itself for at most five seconds of motion each time it comes on the screen. */
  autoplay?: boolean
  /**
   * With pagination, the track and its fades. The client part then draws the
   * box around them that holds the controls, and the dots after it.
   */
  children?: ReactNode
}>

/**
 * The client part of a rail. It keeps a focused item clear of the fades, and
 * with labels it shows the previous and next step controls for a mouse or
 * another fine pointer. Each control shows only when the rail can move that
 * way. Keyboard and screen reader users reach each item directly, so the
 * controls are out of the tab order and hidden from assistive technology.
 * With pagination it draws the dots, marks the current slide when the
 * scrolling settles and goes to the slide of a pressed dot; the step controls
 * then go to the previous or the next slide. With a mouse drag, a mouse can
 * drag the track. With `keepCurrentClear` it brings the current item clear of
 * the fades when the rail loads, when the current item changes and when the
 * width changes. With autoplay the row moves by itself for a short time.
 */
export function RailBehaviour({
  controls,
  pagination,
  snap = false,
  mouseDrag = false,
  dragMomentum = false,
  autoplay = false,
  keepCurrentClear = false,
  children,
}: RailBehaviourProps) {
  const anchorRef = useRef<HTMLDivElement>(null)
  const [reach, setReach] = useState<Reach>({ back: false, forward: false })
  const [current, setCurrent] = useState(0)
  const currentRef = useRef(0)
  /** The slide of the last press on a dot or a control, while the track stays at its target. */
  const pickedRef = useRef<number | null>(null)
  /** True while a move that the rail started has not settled. */
  const goingRef = useRef(false)
  const paginated = pagination !== undefined

  const findTrack = useCallback(() => trackOf(anchorRef.current), [])

  const showCurrent = useCallback((index: number) => {
    currentRef.current = index
    setCurrent(index)
  }, [])

  useLayoutEffect(() => {
    if (!paginated) return
    const track = findTrack()
    if (!track) return
    itemsOf(track).forEach((item, index) =>
      item.toggleAttribute(currentSlideAttribute, index === current),
    )
  }, [current, paginated, findTrack])

  const markSettledSlide = useCallback(
    (track: HTMLElement) => {
      if (track.hasAttribute(draggingAttribute) || track.hasAttribute(coastingAttribute)) return
      goingRef.current = false
      const targets = slideTargetsOf(track, !snap)
      const picked = pickedRef.current
      const pickedTarget = picked === null ? undefined : targets[picked]
      if (
        pickedTarget === undefined ||
        Math.abs(pickedTarget - track.scrollLeft) > positionTolerance
      ) {
        pickedRef.current = null
      }
      showCurrent(currentSlideOf(targets, track.scrollLeft, pickedRef.current))
    },
    [snap, showCurrent],
  )

  const goToSlide = useCallback(
    (index: number) => {
      const track = findTrack()
      const target = track ? slideTargetsOf(track, !snap)[index] : undefined
      if (!track || target === undefined) return
      pickedRef.current = index
      showCurrent(index)
      if (Math.abs(track.scrollLeft - target) <= positionTolerance) return
      goingRef.current = true
      moveTo(track, target)
    },
    [findTrack, snap, showCurrent],
  )

  /** At the end of a drag a snapping rail settles on the nearest slide. */
  const settleAfterDrag = useCallback(
    (track: HTMLElement) => {
      if (snap) {
        const targets = slideTargetsOf(track, !snap)
        const target = targets[currentSlideOf(targets, track.scrollLeft)]
        if (target !== undefined && Math.abs(target - track.scrollLeft) > positionTolerance) {
          moveTo(track, target)
          return
        }
      }
      if (paginated) markSettledSlide(track)
    },
    [snap, paginated, markSettledSlide],
  )
  const releaseDrag = useRef(settleAfterDrag)
  useEffect(() => {
    releaseDrag.current = settleAfterDrag
  }, [settleAfterDrag])

  const dragMotion = useMemo<RailDragMotion | undefined>(
    () =>
      dragMomentum
        ? {
            coast: true,
            restingPositionsOf:
              paginated || snap ? (track) => slideTargetsOf(track, !snap) : undefined,
            oneStep: snap,
          }
        : undefined,
    [dragMomentum, paginated, snap],
  )
  useRailDrag(findTrack, mouseDrag, releaseDrag, dragMotion)
  useRailAutoplay(findTrack, autoplay, autoplayStartDelay)

  useEffect(() => {
    const track = findTrack()
    if (!track) return undefined
    const update = () => setReach(reachOf(track))
    /**
     * A press of a pointer can focus the item that it presses (Firefox
     * focuses a link on a mouse press). A move then would take the item away
     * from under the pointer, and the release would miss it. So a focus that
     * a press gives is left where it is; the item is already in view where
     * the visitor pressed it. Keyboard focus is still corrected.
     */
    let pressing = false
    const pressStarted = () => {
      pressing = true
    }
    const pressEnded = () => {
      window.setTimeout(() => {
        pressing = false
      }, 0)
    }
    const keepFocusClear = (event: FocusEvent) => {
      if (pressing) return
      const item = event.target instanceof Element ? event.target.closest('li') : null
      if (!item || item.parentElement !== track) return
      const correct = () => {
        if (!item.contains(document.activeElement)) return
        const distance = distanceToClear(track, item)
        if (distance === 0) return
        const slideTarget = snap
          ? slideTargetsOf(track, false)[itemsOf(track).indexOf(item)]
          : undefined
        jumpTo(track, slideTarget ?? track.scrollLeft + distance)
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
    const measure = () => {
      update()
      if (paginated && !goingRef.current) markSettledSlide(track)
    }
    measure()
    track.addEventListener('scroll', update, { passive: true })
    track.addEventListener('focusin', keepFocusClear)
    track.addEventListener('pointerdown', pressStarted)
    window.addEventListener('pointerup', pressEnded)
    window.addEventListener('pointercancel', pressEnded)
    const stopSettled = paginated ? onScrollSettled(track, () => markSettledSlide(track)) : null
    const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure)
    resize?.observe(track)
    return () => {
      track.removeEventListener('scroll', update)
      track.removeEventListener('focusin', keepFocusClear)
      track.removeEventListener('pointerdown', pressStarted)
      window.removeEventListener('pointerup', pressEnded)
      window.removeEventListener('pointercancel', pressEnded)
      stopSettled?.()
      resize?.disconnect()
    }
  }, [findTrack, snap, paginated, markSettledSlide])

  useEffect(() => {
    const track = findTrack()
    if (!keepCurrentClear || !track) return undefined
    const rail = track.parentElement ?? track
    let currentItem = currentItemOf(track)
    /**
     * A wheel, a touch, a pointer press or a key in the rail is the visitor's
     * own move. The rail then leaves the row where the visitor put it until
     * the current item changes. A scroll event is not such a sign: a resize
     * that clamps the scroll position sends one too.
     */
    let visitorMoved = false
    const visitorMoves = () => {
      visitorMoved = true
    }
    /**
     * Keyboard focus in the row is the focus correction's: it keeps the
     * focused item clear. A focus that a mouse press leaves on another item
     * does not hold the current item back, for example at Back.
     */
    const hasKeyboardFocus = () =>
      document.activeElement instanceof Element &&
      track.contains(document.activeElement) &&
      document.activeElement.matches(':focus-visible')
    const isBusy = () =>
      visitorMoved ||
      hasKeyboardFocus() ||
      track.hasAttribute(draggingAttribute) ||
      track.hasAttribute(coastingAttribute)
    const keepClear = () => {
      const item = currentItemOf(track)
      if (!item || isBusy()) return
      const distance = distanceToClear(track, item)
      if (distance === 0) return
      const slideTarget = snap
        ? slideTargetsOf(track, false)[itemsOf(track).indexOf(item)]
        : undefined
      jumpTo(track, slideTarget ?? track.scrollLeft + distance)
    }
    const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(keepClear)
    const followCurrent = () => {
      const item = currentItemOf(track)
      if (item === currentItem) return
      if (currentItem) resize?.unobserve(currentItem)
      currentItem = item
      if (item) resize?.observe(item)
      visitorMoved = false
      keepClear()
    }
    const returnFromHistory = (event: PageTransitionEvent) => {
      if (event.persisted) keepClear()
    }
    const marks = new MutationObserver(followCurrent)
    marks.observe(track, { subtree: true, attributes: true, attributeFilter: ['aria-current'] })
    resize?.observe(track)
    if (currentItem) resize?.observe(currentItem)
    keepClear()
    const visitorEvents = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const
    for (const name of visitorEvents) rail.addEventListener(name, visitorMoves, { passive: true })
    window.addEventListener('pageshow', returnFromHistory)
    return () => {
      marks.disconnect()
      resize?.disconnect()
      for (const name of visitorEvents) rail.removeEventListener(name, visitorMoves)
      window.removeEventListener('pageshow', returnFromHistory)
    }
  }, [findTrack, keepCurrentClear, snap])

  function stepBy(direction: -1 | 1) {
    const track = findTrack()
    if (!track) return
    if (paginated) {
      const last = itemsOf(track).length - 1
      goToSlide(Math.min(last, Math.max(0, currentRef.current + direction)))
      return
    }
    const distance = direction * stepOf(track)
    if (prefersLessMotion()) jumpTo(track, track.scrollLeft + distance)
    else track.scrollBy({ left: distance, behavior: 'smooth' })
  }

  const chevron = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={chevronRight.src} width={chevronRight.width} height={chevronRight.height} alt="" />
  )

  const parts = controls ? (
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
  ) : (
    <div ref={anchorRef} hidden />
  )

  if (!pagination) return parts

  const { slideLabels } = pagination
  return (
    <>
      <div className={styles.viewport}>
        {children}
        {parts}
      </div>
      <CarouselDots
        label={pagination.label}
        count={slideLabels.length}
        current={current}
        onSelect={goToSlide}
        getDotLabel={(index) => slideLabels[index] ?? ''}
        tone={pagination.tone}
        className={joinClassNames(styles.dots, pagination.className)}
      />
    </>
  )
}
