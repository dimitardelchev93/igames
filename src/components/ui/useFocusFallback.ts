import { type RefObject, useEffect } from 'react'

function isFocusLost(): boolean {
  return document.activeElement === null || document.activeElement === document.body
}

/**
 * Keeps focus inside an open dialog or panel when its view removes the
 * focused control, for example a Retry button that the loading text
 * replaces, or the remove button of a row. The browser would put focus on
 * the page body; this hook moves it to the fallback element instead, which
 * is the title of the dialog or the panel. Focus that the visitor moves out
 * of the container on purpose stays where it is.
 *
 * A feature that moves focus by itself wins: the hook waits one frame and
 * one task after the removal, and acts only when focus is still on the
 * page body. So a rule that runs in the handler, in an effect or in the
 * next frame sees the lost focus first. A browser ignores focus on a
 * fallback that is not shown, for example the title of a closed dialog.
 */
export function useFocusFallback(
  containerRef: RefObject<HTMLElement | null>,
  fallbackRef: RefObject<HTMLElement | null>,
  active: boolean,
): void {
  useEffect(() => {
    const container = containerRef.current
    if (!active || !container) {
      return
    }
    let lastFocused: Element | null = container.contains(document.activeElement)
      ? document.activeElement
      : null
    let frame = 0
    let task = 0
    const remember = (event: FocusEvent) => {
      lastFocused = event.target instanceof Element ? event.target : null
    }
    const forget = (event: FocusEvent) => {
      if (event.relatedTarget instanceof Node && !container.contains(event.relatedTarget)) {
        lastFocused = null
      }
    }
    const focusFallbackIfStillLost = () => {
      const fallback = fallbackRef.current
      if (isFocusLost() && fallback?.isConnected) {
        fallback.focus()
      }
    }
    const moveLostFocusLater = () => {
      if (!lastFocused || lastFocused.isConnected || !isFocusLost()) {
        return
      }
      lastFocused = null
      cancelAnimationFrame(frame)
      clearTimeout(task)
      frame = requestAnimationFrame(() => {
        task = window.setTimeout(focusFallbackIfStillLost)
      })
    }
    const observer = new MutationObserver(moveLostFocusLater)
    observer.observe(container, { childList: true, subtree: true })
    container.addEventListener('focusin', remember)
    container.addEventListener('focusout', forget)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(task)
      observer.disconnect()
      container.removeEventListener('focusin', remember)
      container.removeEventListener('focusout', forget)
    }
  }, [active, containerRef, fallbackRef])
}
