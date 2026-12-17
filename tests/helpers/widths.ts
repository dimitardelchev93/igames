import { breakpoints, type MediaBreakpoint } from '../../src/config/breakpoints'

/**
 * The test widths of docs/verification.md, in CSS px. They are test points,
 * not breakpoints. The minimum supported width is 280 px.
 */
export const testWidths = [
  280, 320, 360, 375, 390, 402, 412, 430, 480, 600, 768, 820, 1024, 1180, 1280, 1366, 1440, 1536,
  1600, 1920, 2560, 3440, 3840,
] as const

export const supportedWidthRange = [280, 3840] as const

/**
 * Phone, tablet and desktop widths for the engines that do not run the whole
 * sweep.
 */
export const coreWidths = [402, 768, 1600] as const

export const sweepWindowHeight = 900

export const mediaBreakpoints = breakpoints.filter(
  (breakpoint): breakpoint is (typeof breakpoints)[number] & MediaBreakpoint =>
    breakpoint.query === 'media',
)

export const containerBreakpoints = breakpoints.filter(
  (breakpoint) => breakpoint.query === 'container',
)

/**
 * The window widths one pixel below, at and one pixel above each media
 * breakpoint.
 */
export function mediaBreakpointProbeWidths(): number[] {
  return mediaBreakpoints.flatMap(({ width }) => [width - 1, width, width + 1])
}

export function uniqueAscending(widths: Iterable<number>): number[] {
  return [...new Set(widths)].sort((left, right) => left - right)
}
