import { useEffect, type RefObject } from 'react'

/** The horizontal movement, in pixels, before a press becomes a drag. */
export const dragThreshold = 6

/** The track carries this attribute while a drag moves it. */
export const draggingAttribute = 'data-dragging'

type Gesture = {
  pointerId: number
  startX: number
  startScroll: number
  dragging: boolean
}

/**
 * Lets a mouse drag the track sideways. Only a mouse with its main button
 * starts a drag: touch keeps the native scroll with its momentum and the
 * vertical page scroll, and a trackpad, a wheel and the keyboard work as
 * before. A press becomes a drag after a small horizontal movement; until
 * then a plain click, a click with a modifier key and a middle click reach
 * the link. Only the click that ends a real drag is stopped. A press keeps
 * the focus where it is and starts no native drag of a picture or a link.
 * Each position is a whole pixel. `onRelease` runs when a drag ends, also
 * when the pointer is released outside the row or the browser cancels it.
 */
export function useRailDrag(
  trackOf: () => HTMLElement | null,
  enabled: boolean,
  onRelease: RefObject<(track: HTMLElement) => void>,
) {
  useEffect(() => {
    const found = enabled ? trackOf() : null
    if (!found) return undefined
    const track: HTMLElement = found
    let gesture: Gesture | null = null

    const stopWindowListeners = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', cancel)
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
      track.scrollLeft = Math.round(gesture.startScroll - distance)
    }

    function release(event: PointerEvent) {
      if (!gesture || event.pointerId !== gesture.pointerId) return
      if (finish()) {
        stopNextClick()
        onRelease.current(track)
      }
    }

    function cancel(event: PointerEvent) {
      if (!gesture || event.pointerId !== gesture.pointerId) return
      if (finish()) onRelease.current(track)
    }

    const press = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.button !== 0 || gesture) return
      gesture = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startScroll: track.scrollLeft,
        dragging: false,
      }
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', release)
      window.addEventListener('pointercancel', cancel)
    }

    const keepFocusAndSelection = (event: MouseEvent) => {
      if (event.button === 0) event.preventDefault()
    }
    const stopNativeDrag = (event: DragEvent) => event.preventDefault()
    const lost = (event: PointerEvent) => cancel(event)

    track.addEventListener('pointerdown', press)
    track.addEventListener('mousedown', keepFocusAndSelection)
    track.addEventListener('dragstart', stopNativeDrag)
    track.addEventListener('lostpointercapture', lost)
    return () => {
      finish()
      track.removeEventListener('pointerdown', press)
      track.removeEventListener('mousedown', keepFocusAndSelection)
      track.removeEventListener('dragstart', stopNativeDrag)
      track.removeEventListener('lostpointercapture', lost)
    }
  }, [trackOf, enabled, onRelease])
}
