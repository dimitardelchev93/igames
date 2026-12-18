/**
 * The motion of a rail after a mouse drag: the speed at the release, the
 * coast that follows a flick, the resting position that a glide goes to and
 * the path of that glide. Each function is pure; positions are scroll
 * positions in CSS px and speeds are in px for each millisecond, positive
 * toward the end of the row.
 */

/** Pointer samples older than this before the release do not count toward the speed. */
export const speedWindow = 100

/** A pointer that rested this long before the release has no speed. */
export const restTime = 40

/** Samples that span less time than this give no reliable speed. */
const shortestSpan = 8

/** The highest speed that a release can give, so one fast flick cannot throw the row far. */
export const topSpeed = 6

/** Below this speed a release does not coast. */
export const coastThreshold = 0.05

/**
 * The time constant of the coast. The speed falls to 37% after this time
 * and the coast travels the release speed multiplied by it.
 */
export const coastTimeConstant = 325

/** A coast ends when less than this distance is left. */
const coastEndDistance = 0.5

/** From this speed a release is a flick, which never goes back against its own direction. */
export const flickSpeed = 0.3

/** Two positions closer than this are the same position. */
const samePosition = 1

/** The shortest and the longest glide to a resting position. */
export const shortestGlide = 240
export const longestGlide = 600

export type MotionSample = Readonly<{ time: number; position: number }>

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value))
}

/**
 * The speed of the row at the release: the change of position over the
 * samples of the last `speedWindow` milliseconds. A pointer that rested
 * before the release, or too few samples, give 0.
 */
export function releaseSpeedOf(samples: readonly MotionSample[], releaseTime: number): number {
  const last = samples.at(-1)
  if (!last || releaseTime - last.time > restTime) return 0
  const first = samples.find((sample) => releaseTime - sample.time <= speedWindow)
  if (!first || last.time - first.time < shortestSpan) return 0
  const speed = (last.position - first.position) / (last.time - first.time)
  return clamp(speed, -topSpeed, topSpeed)
}

/** The distance that a coast from this speed travels in all; 0 below the coast threshold. */
export function coastDistanceOf(speed: number): number {
  return Math.abs(speed) < coastThreshold ? 0 : speed * coastTimeConstant
}

/** The position of a coast after `elapsed` milliseconds: fast at first, then ever slower. */
export function coastPositionAt(start: number, speed: number, elapsed: number): number {
  return start + coastDistanceOf(speed) * (1 - Math.exp(-Math.max(0, elapsed) / coastTimeConstant))
}

/** True when the coast has less than half a pixel left to travel. */
export function coastHasEnded(speed: number, elapsed: number): boolean {
  const left =
    Math.abs(coastDistanceOf(speed)) * Math.exp(-Math.max(0, elapsed) / coastTimeConstant)
  return left < coastEndDistance
}

function nearestOf(positions: readonly number[], position: number): number | undefined {
  let nearest: number | undefined
  for (const candidate of positions) {
    if (nearest === undefined || Math.abs(candidate - position) < Math.abs(nearest - position)) {
      nearest = candidate
    }
  }
  return nearest
}

/**
 * The resting position after a release: the one nearest to where the coast
 * would end. A flick never goes back against its own direction; when the
 * nearest resting position is behind the row, it goes to the next one in the
 * direction of the flick, if there is one.
 */
export function restingPositionOf(
  restingPositions: readonly number[],
  position: number,
  speed: number,
): number | undefined {
  const chosen = nearestOf(restingPositions, position + coastDistanceOf(speed))
  if (chosen === undefined || Math.abs(speed) < flickSpeed) return chosen
  const direction = Math.sign(speed)
  if ((chosen - position) * direction > samePosition) return chosen
  const ahead = restingPositions.filter(
    (candidate) => (candidate - position) * direction > samePosition,
  )
  return nearestOf(ahead, position) ?? chosen
}

/**
 * The resting positions that one drag can reach when it moves one slide at a
 * time: the position nearest to where the drag started, and the one on each
 * side of it.
 */
export function oneStepFrom(restingPositions: readonly number[], start: number): number[] {
  const nearest = nearestOf(restingPositions, start)
  const index = nearest === undefined ? -1 : restingPositions.indexOf(nearest)
  if (index < 0) return []
  return restingPositions.slice(Math.max(0, index - 1), index + 2)
}

/** The time of a glide: longer for a longer distance, within the shortest and the longest glide. */
export function glideDurationOf(distance: number): number {
  return clamp(shortestGlide + Math.abs(distance) / 2, shortestGlide, longestGlide)
}

/**
 * The position of a glide from `from` to `to` after `elapsed` milliseconds.
 * The glide starts with the release speed when that speed points toward the
 * target, so the row continues the motion of the hand, and it slows smoothly
 * to rest on the target. The start speed is limited so the glide never
 * passes the target; a speed away from the target is not used.
 */
export function glidePositionAt(
  from: number,
  to: number,
  speed: number,
  duration: number,
  elapsed: number,
): number {
  if (duration <= 0 || elapsed >= duration) return to
  const progress = Math.max(0, elapsed) / duration
  const distance = to - from
  const launch =
    Math.sign(speed) === Math.sign(distance)
      ? Math.sign(distance) * Math.min(Math.abs(speed) * duration, 3 * Math.abs(distance))
      : 0
  const toward = progress * progress * (3 - 2 * progress)
  const carried = progress * (1 - progress) * (1 - progress)
  return from + distance * toward + launch * carried
}

/** True when the visitor asks the system for less motion. */
export function prefersLessMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}
