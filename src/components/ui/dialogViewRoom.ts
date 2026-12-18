/**
 * The block size of the content of the view, as a CSS length on the view.
 * The stylesheet keeps the view at least this tall, up to its least room, so
 * a short view never gets more space than it needs.
 */
export const viewContentHeightProperty = '--dialog-view-content-block-size'

/**
 * The attribute on the dialog surface while the whole dialog scrolls: the
 * title, the view and the actions together do not fit when the view keeps
 * its least room. The view then shows all its content and does not scroll
 * by itself.
 */
export const wholeScrollAttribute = 'data-whole-scroll'

export type DialogParts = Readonly<{
  surface: HTMLElement
  header: HTMLElement
  view: HTMLElement
  viewContent: HTMLElement
  actions: HTMLElement | null
}>

function readPaddingBlock(element: HTMLElement): number {
  const style = getComputedStyle(element)
  return Number.parseFloat(style.paddingBlockStart) + Number.parseFloat(style.paddingBlockEnd)
}

/**
 * Whether the header, the view at its least room and the actions fit in the
 * surface. The least room is the resolved minimum block size of the view,
 * which does not change between the two modes, so the choice does not flip
 * back and forth.
 */
export function fitsWithPinnedParts({ surface, header, view, actions }: DialogParts): boolean {
  const available = surface.clientHeight - readPaddingBlock(surface)
  const needed =
    header.getBoundingClientRect().height +
    Number.parseFloat(getComputedStyle(view).minBlockSize) +
    (actions?.getBoundingClientRect().height ?? 0)
  return needed <= available + 0.5
}

/**
 * Brings a control of the dialog whole into sight, with the scroll padding
 * of its scrolling areas. Browsers differ when a control is partly in sight
 * as it takes focus: Firefox leaves it as it is, Chromium scrolls it.
 */
export function bringIntoSight(control: Element) {
  control.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

/**
 * A change of mode moves the controls: the focused control, for example the
 * field that took focus when the dialog opened, comes back into sight.
 */
function keepFocusInSight(surface: HTMLElement) {
  const focused = document.activeElement
  if (focused instanceof HTMLElement && surface.contains(focused)) {
    bringIntoSight(focused)
  }
}

/**
 * Keeps the measured content height and the scroll mode of an open dialog
 * up to date while its content, its text size or the window changes.
 * Returns the function that stops it.
 */
export function trackViewRoom(parts: DialogParts): () => void {
  if (typeof ResizeObserver === 'undefined') {
    return () => undefined
  }
  const { surface, header, view, viewContent, actions } = parts
  const update = () => {
    view.style.setProperty(
      viewContentHeightProperty,
      `${viewContent.getBoundingClientRect().height}px`,
    )
    const scrollsWhole = !fitsWithPinnedParts(parts)
    if (surface.hasAttribute(wholeScrollAttribute) === scrollsWhole) {
      return
    }
    surface.toggleAttribute(wholeScrollAttribute, scrollsWhole)
    keepFocusInSight(surface)
  }
  const observer = new ResizeObserver(update)
  for (const part of [surface, header, viewContent, actions]) {
    if (part) {
      observer.observe(part)
    }
  }
  update()
  return () => {
    observer.disconnect()
    view.style.removeProperty(viewContentHeightProperty)
    surface.removeAttribute(wholeScrollAttribute)
  }
}
