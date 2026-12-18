import { readMediaBreakpoints } from './breakpoints'

/**
 * The test widths of docs/verification.md, in CSS px. They are test points,
 * not breakpoints, and the only list of test widths. The minimum supported
 * width is 280 px.
 */
export const testWidths = [
  280, 320, 360, 375, 390, 402, 412, 430, 480, 600, 768, 820, 1024, 1180, 1280, 1366, 1440, 1536,
  1600, 1920, 2560, 3440, 3840,
] as const

export const supportedWidthRange = [280, 3840] as const

export const sweepWindowHeight = 900

/**
 * The window widths one pixel below, at and one pixel above a width.
 */
export function aroundWidth(width: number): number[] {
  return [width - 1, width, width + 1]
}

/**
 * The window widths one pixel below, at and one pixel above each media
 * breakpoint of the Sass list.
 */
export function mediaBreakpointProbeWidths(): number[] {
  return readMediaBreakpoints().flatMap(({ width }) => aroundWidth(width))
}

export function uniqueAscending(widths: Iterable<number>): number[] {
  return [...new Set(widths)].sort((left, right) => left - right)
}
