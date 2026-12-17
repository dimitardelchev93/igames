/**
 * The attribute on the root element while a dialog locks the page scroll.
 * Its value is "gutter" when a classic scrollbar takes space, so the global
 * styles keep that space and the page does not move sideways. Overlay and
 * hidden scrollbars take no space and get no gutter.
 */
export const scrollLockAttribute = 'data-scroll-locked'

let activeLocks = 0

/**
 * Stops the page behind a dialog from scrolling and returns the function that
 * ends this lock. The page unlocks when the last lock ends; a second call of
 * the same function does nothing.
 */
export function lockDocumentScroll(): () => void {
  const root = document.documentElement
  if (activeLocks === 0) {
    const scrollbarTakesSpace = window.innerWidth > root.clientWidth
    root.setAttribute(scrollLockAttribute, scrollbarTakesSpace ? 'gutter' : '')
  }
  activeLocks += 1

  let isLocked = true
  return () => {
    if (!isLocked) {
      return
    }
    isLocked = false
    activeLocks -= 1
    if (activeLocks === 0) {
      root.removeAttribute(scrollLockAttribute)
    }
  }
}
