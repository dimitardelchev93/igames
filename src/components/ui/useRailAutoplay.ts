import { useEffect } from 'react'

import { maxScrollOf } from './railGeometry'
import {
  autoplayMotionAfter,
  autoplayResumeTime,
  autoplayStateAfter,
  initialAutoplayState,
  isAutoplayRunning,
  type AutoplayEvent,
  type AutoplayMotion,
  type AutoplayState,
} from './railAutoplay'
import { prefersLessMotion } from './railMotion'

/** A scroll position further than this from the last one that the movement set is manual input. */
const ownScrollTolerance = 1.5

/** Input on the track that counts as manual interaction. */
const manualInputEvents = ['pointerdown', 'wheel', 'touchstart'] as const

/**
 * Moves a rail slowly on its own, for at most five seconds of motion each
 * time it comes on the screen. The movement sets the scroll position on
 * animation frames, outside React state, so it causes no React render, and it
 * requests no frame while it is held or after its budget. The rules are in
 * `railAutoplay.ts`: a hover holds it until five seconds after the hover;
 * manual input and keyboard focus end it for this appearance; a hidden tab, a
 * rail off the screen and a row that fits hold it; with the reduced motion
 * preference it never moves.
 */
export function useRailAutoplay(
  trackOf: () => HTMLElement | null,
  enabled: boolean,
  startDelay: number,
): void {
  useEffect(() => {
    const found = enabled ? trackOf() : null
    if (!found) return undefined
    const track: HTMLElement = found
    const rail = track.parentElement ?? track
    let state: AutoplayState = initialAutoplayState(
      prefersLessMotion(),
      performance.now(),
      startDelay,
    )
    let motion: AutoplayMotion = { position: track.scrollLeft, direction: 1, spent: 0 }
    let lastSet: number | null = null
    let frame = 0
    let lastFrame: number | null = null
    let timer = 0

    const step = (now: number) => {
      const elapsed = lastFrame === null ? 0 : now - lastFrame
      lastFrame = now
      motion = autoplayMotionAfter(motion, elapsed, maxScrollOf(track))
      lastSet = motion.position
      track.scrollLeft = motion.position
      state = autoplayStateAfter(state, { type: 'moved', spent: motion.spent })
      /**
       * The frame time can be earlier than the time at which the movement
       * started, so the check reads the clock itself.
       */
      if (isAutoplayRunning(state, performance.now())) {
        frame = window.requestAnimationFrame(step)
      } else {
        frame = 0
        lastFrame = null
      }
    }

    const stopFrames = () => {
      window.cancelAnimationFrame(frame)
      frame = 0
      lastFrame = null
    }

    /** Starts or stops the frames and the one resume timer for the current state. */
    const apply = () => {
      const now = performance.now()
      const running = isAutoplayRunning(state, now)
      window.clearTimeout(timer)
      if (running && frame === 0) {
        motion = { ...motion, position: track.scrollLeft, spent: state.spent }
        frame = window.requestAnimationFrame(step)
      } else if (!running && frame !== 0) {
        stopFrames()
      }
      const resumeAt = running ? null : autoplayResumeTime(state, now)
      if (resumeAt !== null) timer = window.setTimeout(apply, resumeAt - now)
    }

    const dispatch = (event: AutoplayEvent) => {
      state = autoplayStateAfter(state, event)
      apply()
    }

    const manualInput = () => dispatch({ type: 'manualInput' })
    const scrolled = () => {
      if (lastSet !== null && Math.abs(track.scrollLeft - lastSet) <= ownScrollTolerance) return
      lastSet = null
      manualInput()
    }
    const hoverStarted = (event: PointerEvent) => {
      if (event.pointerType === 'mouse')
        dispatch({ type: 'hover', over: true, at: performance.now() })
    }
    const hoverEnded = (event: PointerEvent) => {
      if (event.pointerType === 'mouse')
        dispatch({ type: 'hover', over: false, at: performance.now() })
    }
    const focused = (event: FocusEvent) => {
      if (event.target instanceof Element && event.target.matches(':focus-visible')) {
        dispatch({ type: 'keyboardFocus' })
      }
    }
    const visibilityChanged = () => dispatch({ type: 'visibility', hidden: document.hidden })
    const lessMotionQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null
    const motionPreferenceChanged = () =>
      dispatch({ type: 'motionPreference', lessMotion: lessMotionQuery?.matches ?? false })
    const measure = () => dispatch({ type: 'overflow', overflows: maxScrollOf(track) > 0 })

    const onscreen =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver((entries) => {
            const entry = entries.at(-1)
            if (entry) dispatch({ type: 'onscreen', onscreen: entry.isIntersecting })
          })
    onscreen?.observe(track)
    if (!onscreen) dispatch({ type: 'onscreen', onscreen: true })
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    resize?.observe(track)
    measure()

    manualInputEvents.forEach((type) =>
      track.addEventListener(type, manualInput, { passive: true }),
    )
    track.addEventListener('scroll', scrolled, { passive: true })
    track.addEventListener('focusin', focused)
    rail.addEventListener('pointerenter', hoverStarted)
    rail.addEventListener('pointerleave', hoverEnded)
    document.addEventListener('visibilitychange', visibilityChanged)
    lessMotionQuery?.addEventListener('change', motionPreferenceChanged)

    return () => {
      stopFrames()
      window.clearTimeout(timer)
      onscreen?.disconnect()
      resize?.disconnect()
      manualInputEvents.forEach((type) => track.removeEventListener(type, manualInput))
      track.removeEventListener('scroll', scrolled)
      track.removeEventListener('focusin', focused)
      rail.removeEventListener('pointerenter', hoverStarted)
      rail.removeEventListener('pointerleave', hoverEnded)
      document.removeEventListener('visibilitychange', visibilityChanged)
      lessMotionQuery?.removeEventListener('change', motionPreferenceChanged)
    }
  }, [trackOf, enabled, startDelay])
}
