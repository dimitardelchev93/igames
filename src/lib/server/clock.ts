import 'server-only'

/** The time in milliseconds since the Unix epoch. Tests pass a fixed clock. */
export type Clock = () => number

export const systemClock: Clock = () => Date.now()

export const MILLISECONDS_PER_SECOND = 1000
export const MILLISECONDS_PER_MINUTE = 60 * MILLISECONDS_PER_SECOND
export const MILLISECONDS_PER_HOUR = 60 * MILLISECONDS_PER_MINUTE
export const MILLISECONDS_PER_DAY = 24 * MILLISECONDS_PER_HOUR

/**
 * Whole seconds of a time in milliseconds, rounded down, as a JWT and a cookie Max-Age keep them.
 */
export function toWholeSeconds(milliseconds: number): number {
  return Math.floor(milliseconds / MILLISECONDS_PER_SECOND)
}
