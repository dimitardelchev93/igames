import { useEffect, useRef, type RefObject } from 'react'

import { maxScrollOf, positionTolerance } from './railGeometry'
import {
  coastDistanceOf,
  coastHasEnded,
  coastPositionAt,
  glideDurationOf,
  glidePositionAt,
  oneStepFrom,
  prefersLessMotion,
  releaseSpeedOf,
  restingPositionOf,
  speedWindow,
  type MotionSample,
} from './railMotion'

/**
 * The horizontal movement, in pixels, before a press becomes a drag. It is
 * short, so the row answers the hand at once, and long enough that the small
 * movement of a normal click still reaches the link.
 */
export const dragThreshold = 6

/** The track carries this attribute while a drag moves it. */
export const draggingAttribute = 'data-dragging'

/** A press on one of these keeps its native focus. */
const nativeControls = 'button, summary, input, select, textarea, label'

/** The track carries this attribute while it coasts or glides after a drag. */
export const coastingAttribute = 'data-coasting'

/**
 * What the row does after a drag. Without it, the row stays where the
 * pointer left it.
 */
export type RailDragMotion = Readonly<{
  /** A flick coasts on and slows down smoothly. */
  coast?: boolean
  /**
   * The scroll positions where the row can come to rest, in order. The row
   * then glides to one of them after each drag: the one nearest to where the
   * coast would end, and never back against a flick.
   */
  restingPositionsOf?: (track: HTMLElement) => readonly number[]
  /**
   * One drag reaches at most the next or the previous resting position from
   * where it started, also after a fast flick.
   */
  oneStep?: boolean
}>

type Gesture = {
  pointerId: number
  startX: number
  startScroll: number
  dragging: boolean
  /** The press stopped a coast, so its click goes to a link that moved under the pointer. */
  stoppedMotion: boolean
  samples: MotionSample[]
}

/** Input that stops a coast or a glide at once, wherever it happens. */
const interruptingEvents = ['pointerdown', 'wheel', 'touchstart', 'keydown'] as const

/**
 * Lets a mouse drag the track sideways. Only a mouse with its main button
 * starts a drag: touch keeps the native scroll with its momentum and the
 * vertical page scroll, and a trackpad, a wheel and the keyboard work as
 * before. A press becomes a drag after a small horizontal movement; until
 * then a plain click, a click with a modifier key and a middle click reach
 * the link. Only the click that ends a real drag is stopped, and the click of
 * a press that stopped a moving row. A press keeps the focus and the text
 * selection where they are and starts no native drag of a picture or a link;
 * a double click still selects a word.
 * Each position is a whole pixel.
 *
 * With `motion`, a flick coasts on and the row can glide to a resting
 * position; new input of each kind stops that motion at once, and with the
 * reduced motion preference the row goes to its resting position at once and
 * does not coast. `onRelease` runs when the row comes to rest after a drag,
 * also when the pointer is released outside the row or the browser cancels
 * it; it does not run when new input stops the motion, because that input
 * moves the row.
 */
export function useRailDrag(
  trackOf: () => HTMLElement | null,
  enabled: boolean,
  onRelease: RefObject<(track: HTMLElement) => void>,
  motion?: RailDragMotion,
) {
  const motionRef = useRef(motion)
  useEffect(() => {
    motionRef.current = motion
  })

  useEffect(() => {
    const found = enabled ? trackOf() : null
    if (!found) return undefined
    const track: HTMLElement = found
    let gesture: Gesture | null = null
    let frame = 0
    let moving = false
    /** The press that stopped a coast or a glide, so its click can be stopped too. */
    let stoppingPress: Event | null = null

    const stopWindowListeners = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', cancel)
    }

    /**
     * Snapping stays off from the release of a drag until the row rests, so
     * the browser cannot pull the row to a snap point before the glide owns
     * it (WebKit did so when the drag attribute went away first).
     */
    const holdSnapping = () => track.style.setProperty('scroll-snap-type', 'none')
    const allowSnapping = () => {
      track.style.removeProperty('scroll-snap-type')
      if (track.getAttribute('style') === '') track.removeAttribute('style')
    }

    const stopMotion = (): boolean => {
      if (!moving) return false
      moving = false
      window.cancelAnimationFrame(frame)
      interruptingEvents.forEach((type) =>
        window.removeEventListener(type, interrupt, { capture: true }),
      )
      window.removeEventListener('resize', resized)
      track.removeAttribute(coastingAttribute)
      allowSnapping()
      return true
    }

    function interrupt(event: Event) {
      if (stopMotion() && event.type === 'pointerdown') stoppingPress = event
    }

    /** A resize changes the resting positions, so the motion ends and the rail settles again. */
    function resized() {
      if (stopMotion()) onRelease.current(track)
    }

    /**
     * Moves the track along `positionAt` on each animation frame until `ended`
     * says so. Snapping is off during the motion, so the browser does not
     * pull the row to a snap point on each frame.
     */
    const animate = (
      positionAt: (elapsed: number) => number,
      ended: (elapsed: number, position: number) => boolean,
    ) => {
      moving = true
      track.setAttribute(coastingAttribute, '')
      holdSnapping()
      interruptingEvents.forEach((type) =>
        window.addEventListener(type, interrupt, { capture: true, passive: true }),
      )
      window.addEventListener('resize', resized)
      const begin = performance.now()
      const step = (now: number) => {
        const elapsed = Math.max(0, now - begin)
        const position = positionAt(elapsed)
        track.scrollLeft = Math.round(position)
        if (ended(elapsed, position)) {
          stopMotion()
          onRelease.current(track)
          return
        }
        frame = window.requestAnimationFrame(step)
      }
      frame = window.requestAnimationFrame(step)
    }

    /** Starts the motion after a release; false when the row stays where it is. */
    const moveOn = (speed: number, dragStart: number): boolean => {
      const settings = motionRef.current
      if (!settings) return false
      const lessMotion = prefersLessMotion()
      const start = track.scrollLeft
      const allPositions = settings.restingPositionsOf?.(track) ?? []
      const restingPositions = settings.oneStep
        ? oneStepFrom(allPositions, dragStart)
        : allPositions
      const handSpeed = settings.coast && !lessMotion ? speed : 0
      const target = restingPositionOf(restingPositions, start, handSpeed)
      if (target !== undefined) {
        if (Math.abs(target - start) <= positionTolerance) return false
        if (lessMotion) {
          track.scrollLeft = Math.round(target)
          return false
        }
        const duration = glideDurationOf(target - start)
        animate(
          (elapsed) => glidePositionAt(start, target, handSpeed, duration, elapsed),
          (elapsed) => elapsed >= duration,
        )
        return true
      }
      if (coastDistanceOf(handSpeed) === 0) return false
      const largest = maxScrollOf(track)
      animate(
        (elapsed) => Math.min(largest, Math.max(0, coastPositionAt(start, handSpeed, elapsed))),
        (elapsed, position) =>
          coastHasEnded(handSpeed, elapsed) ||
          (handSpeed < 0 && position <= 0) ||
          (handSpeed > 0 && position >= largest),
      )
      return true
    }

    const finish = (): boolean => {
      const ended = gesture
      gesture = null
      stopWindowListeners()
      track.removeAttribute(draggingAttribute)
      if (ended && track.hasPointerCapture?.(ended.pointerId)) {
        track.releasePointerCapture(ended.pointerId)
      }
      return ended?.dragging ?? false
    }

    const stopNextClick = () => {
      const stop = (event: MouseEvent) => {
        event.preventDefault()
        event.stopPropagation()
      }
      track.addEventListener('click', stop, { capture: true, once: true })
      window.setTimeout(() => track.removeEventListener('click', stop, { capture: true }), 0)
    }

    function move(event: PointerEvent) {
      if (!gesture || event.pointerId !== gesture.pointerId) return
      if (event.buttons === 0) {
        if (finish()) onRelease.current(track)
        return
      }
      const distance = event.clientX - gesture.startX
      if (!gesture.dragging) {
        if (Math.abs(distance) < dragThreshold) return
        gesture.dragging = true
        track.setAttribute(draggingAttribute, '')
        track.setPointerCapture?.(event.pointerId)
        window.getSelection()?.removeAllRanges()
      }
      const position = gesture.startScroll - distance
      gesture.samples.push({ time: event.timeStamp, position })
      const oldest = gesture.samples.findIndex(
        (sample) => event.timeStamp - sample.time <= speedWindow,
      )
      if (oldest > 0) gesture.samples.splice(0, oldest)
      track.scrollLeft = Math.round(position)
    }

    function release(event: PointerEvent) {
      if (!gesture || event.pointerId !== gesture.pointerId) return
      const { samples, stoppedMotion, startScroll, dragging } = gesture
      if (dragging) holdSnapping()
      if (finish()) {
        stopNextClick()
        if (!moveOn(releaseSpeedOf(samples, event.timeStamp), startScroll)) {
          allowSnapping()
          onRelease.current(track)
        }
      } else if (stoppedMotion) {
        stopNextClick()
      }
    }

    function cancel(event: PointerEvent) {
      if (!gesture || event.pointerId !== gesture.pointerId) return
      if (finish()) onRelease.current(track)
    }

    const press = (event: PointerEvent) => {
      const stoppedMotion = stoppingPress === event
      stoppingPress = null
      if (event.pointerType !== 'mouse' || event.button !== 0 || gesture) return
      gesture = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startScroll: track.scrollLeft,
        dragging: false,
        stoppedMotion,
        samples: [],
      }
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', release)
      window.addEventListener('pointercancel', cancel)
    }

    /**
     * The second press of a double click selects a word, as elsewhere in a
     * page, and starts no drag. A press on a native control, such as the
     * summary of a disclosure, focuses it as elsewhere in a page. Each other
     * press of the main button keeps the focus and the selection where they
     * are.
     */
    const keepFocusAndSelection = (event: MouseEvent) => {
      if (event.button !== 0) return
      if (event.target instanceof Element && event.target.closest(nativeControls)) return
      if (event.detail >= 2) {
        if (gesture && !gesture.dragging) finish()
        return
      }
      event.preventDefault()
    }
    const stopNativeDrag = (event: DragEvent) => event.preventDefault()
    const lost = (event: PointerEvent) => cancel(event)

    track.addEventListener('pointerdown', press)
    track.addEventListener('mousedown', keepFocusAndSelection)
    track.addEventListener('dragstart', stopNativeDrag)
    track.addEventListener('lostpointercapture', lost)
    return () => {
      finish()
      stopMotion()
      track.removeEventListener('pointerdown', press)
      track.removeEventListener('mousedown', keepFocusAndSelection)
      track.removeEventListener('dragstart', stopNativeDrag)
      track.removeEventListener('lostpointercapture', lost)
    }
  }, [trackOf, enabled, onRelease])
}
