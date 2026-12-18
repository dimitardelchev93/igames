/**
 * The measurements of a rail track: how far it can move, where each item
 * starts, and how far a focused item is from clear of the fades. WebKit keeps
 * a scroll position in whole pixels, so each position that the rail sets is a
 * whole pixel and each comparison allows a tolerance.
 */

/** Two scroll positions closer than this are the same position. */
export const positionTolerance = 1

export type Reach = Readonly<{ back: boolean; forward: boolean }>

export function maxScrollOf(track: HTMLElement): number {
  return Math.max(0, Math.round(track.scrollWidth - track.clientWidth))
}

export function reachOf(track: HTMLElement): Reach {
  return {
    back: track.scrollLeft > positionTolerance,
    forward: track.scrollLeft + track.clientWidth < track.scrollWidth - positionTolerance,
  }
}

/**
 * A scroll padding in px. A browser reports a scroll padding with a
 * percentage unresolved, for example `max(32px, 50% - 640px)`; the rail sets
 * such a scroll padding only equal to the padding of the same side, which the
 * browser reports in px, so the padding gives its value.
 */
function lengthOf(scrollPadding: string, padding: string): number {
  if (/^-?[\d.]+px$/.test(scrollPadding)) return Number.parseFloat(scrollPadding)
  if (scrollPadding === 'auto' || scrollPadding === '') return 0
  return Number.parseFloat(padding) || 0
}

export function scrollPaddingOf(track: HTMLElement): Readonly<{ start: number; end: number }> {
  const style = getComputedStyle(track)
  return {
    start: lengthOf(style.scrollPaddingInlineStart, style.paddingInlineStart),
    end: lengthOf(style.scrollPaddingInlineEnd, style.paddingInlineEnd),
  }
}

/**
 * One step: the visible width less the part under the end fade, so the item
 * under the fade becomes the first fully visible one.
 */
export function stepOf(track: HTMLElement): number {
  return Math.max(track.clientWidth - scrollPaddingOf(track).end, track.clientWidth / 2)
}

/**
 * The distance that brings an item clear of the fades: negative to move it
 * toward the end, positive toward the start, 0 when it is already clear. A
 * browser scrolls a focused item into view only when it is hidden enough, and
 * not every browser counts the scroll padding, so the rail checks it itself.
 * The distance is rounded away from 0 to whole pixels: WebKit keeps a scroll
 * position in whole pixels, so a fraction would leave the item part under the
 * fade, and each check would ask again for the same fraction. An item wider
 * than the clear space is aligned at the start, so the check never moves it
 * back and forth.
 */
export function distanceToClear(track: HTMLElement, item: HTMLElement): number {
  const trackBox = track.getBoundingClientRect()
  const itemBox = item.getBoundingClientRect()
  const padding = scrollPaddingOf(track)
  const start = trackBox.left + padding.start
  const end = trackBox.right - padding.end
  if (itemBox.width > end - start) return Math.floor(itemBox.left - start)
  if (itemBox.left < start) return Math.floor(itemBox.left - start)
  if (itemBox.right > end) return Math.ceil(itemBox.right - end)
  return 0
}

export function itemsOf(track: HTMLElement): HTMLElement[] {
  return Array.from(track.children).filter(
    (child): child is HTMLElement => child instanceof HTMLElement,
  )
}

/**
 * The scroll position of each slide, in whole pixels from 0 to the largest
 * position. A slide's natural target puts its item at the start of the
 * visible row, after the scroll padding. When the last natural target is
 * beyond the largest position, several items near the end could not reach
 * the start; with `spread` the targets are then scaled in proportion, so the
 * last slide is the end of the row and each slide keeps its own target.
 * Without `spread`, as for a snapping rail, each target stays an item start
 * and the end items share the largest position.
 */
export function slideTargetsOf(track: HTMLElement, spread = true): number[] {
  const trackLeft = track.getBoundingClientRect().left + track.clientLeft
  const paddingStart = scrollPaddingOf(track).start
  const largest = maxScrollOf(track)
  const natural = itemsOf(track).map((item) =>
    Math.max(0, item.getBoundingClientRect().left - trackLeft + track.scrollLeft - paddingStart),
  )
  const last = natural.at(-1) ?? 0
  if (spread && last > largest + positionTolerance) {
    return natural.map((start) => Math.round((start * largest) / last))
  }
  return natural.map((start) => Math.min(largest, Math.round(start)))
}

/**
 * The current slide at a scroll position: the slide whose target is nearest.
 * Targets within the tolerance of each other are one place (a snapping rail
 * can have them at its end); of those, the last is current, unless the slide that a press picked is one of them and the
 * track is still at its target. So a scroll to the end shows the last dot, and
 * a press on an earlier dot that shares the end target keeps that dot current.
 */
export function currentSlideOf(
  targets: readonly number[],
  position: number,
  picked: number | null = null,
): number {
  if (targets.length === 0) return 0
  let nearest = 0
  targets.forEach((target, index) => {
    if (Math.abs(target - position) < Math.abs((targets[nearest] ?? 0) - position)) nearest = index
  })
  const nearestTarget = targets[nearest] ?? 0
  const samePlace = targets.flatMap((target, index) =>
    Math.abs(target - nearestTarget) <= positionTolerance ? [index] : [],
  )
  const pickedTarget = picked === null ? undefined : targets[picked]
  if (
    picked !== null &&
    pickedTarget !== undefined &&
    samePlace.includes(picked) &&
    Math.abs(pickedTarget - position) <= positionTolerance
  ) {
    return picked
  }
  return samePlace.at(-1) ?? nearest
}
