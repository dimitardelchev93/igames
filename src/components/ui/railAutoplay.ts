/**
 * The slow automatic movement of a rail: the position after each frame, with
 * an eased turn at each end and an eased stop at the end of its motion budget,
 * and the rules that hold it. Each function is pure; positions are scroll
 * positions in CSS px and times are in milliseconds.
 */

/** The cruising speed: 14 CSS px for each second, inside the range of 12 to 16. */
export const autoplaySpeed = 14 / 1000

/** Over this distance before an end the movement slows down, and after it speeds up again. */
export const turnDistance = 16

/** The lowest share of the cruising speed in a turn, so the row always reaches the end. */
const turnFloor = 0.15

/**
 * The most motion time for each time the rail comes on the screen. Motion
 * that starts by itself and lasts five seconds or less needs no pause
 * control (WCAG 2.2.2), so the row has none. The budget counts motion time
 * only, and a hold by the visitor does not extend it.
 */
export const motionBudget = 5000

/** In this last part of the budget the movement slows down evenly to a stop. */
export const stopTime = 1000

/** A frame longer than this counts as this long, so a late frame never makes a jump. */
export const longestFrame = 50

/** The first motion waits this long after the rail starts, so the page settles first. */
export const autoplayStartDelay = 1500

/** After a hover ends the movement waits this long before it resumes. */
export const resumeDelay = 5000

export type AutoplayDirection = 1 | -1

export type AutoplayMotion = Readonly<{
  position: number
  direction: AutoplayDirection
  /** The motion time used of the budget in this appearance of the rail. */
  spent: number
}>

/**
 * The share of the cruising speed at a distance from the end ahead: 1 far
 * from the end, then a fall to `turnFloor` at the end with an even
 * deceleration, as a body that brakes evenly. The 16 px on each side of a
 * turn take about 2 seconds, so the row never looks stuck at an end.
 */
export function turnShareAt(distanceToEnd: number): number {
  const progress = Math.min(1, Math.max(0, distanceToEnd / turnDistance))
  return turnFloor + (1 - turnFloor) * Math.sqrt(progress)
}

/**
 * The share of the cruising speed with `remaining` milliseconds of the budget
 * left: 1 until the last `stopTime`, then an even fall to 0, so the row stops
 * with no jerk.
 */
export function budgetShareAt(remaining: number): number {
  return Math.sqrt(Math.min(1, Math.max(0, remaining / stopTime)))
}

/**
 * The motion after `elapsed` milliseconds over a range from 0 to `largest`.
 * The speed falls smoothly before each end, the direction turns at the end,
 * and the speed rises smoothly after it, so the row never jumps and never
 * leaves the range. The motion time counts against `budget`, and the speed
 * falls to 0 at its end. A range of 0 has no motion.
 */
export function autoplayMotionAfter(
  motion: AutoplayMotion,
  elapsed: number,
  largest: number,
  budget = motionBudget,
): AutoplayMotion {
  if (largest <= 0) return { position: 0, direction: motion.direction, spent: motion.spent }
  let { position, direction, spent } = motion
  position = Math.min(largest, Math.max(0, position))
  let left = Math.min(longestFrame, Math.max(0, elapsed), Math.max(0, budget - spent))
  const slice = 4
  while (left > 0) {
    const time = Math.min(slice, left)
    left -= time
    spent += time
    const ahead = direction > 0 ? largest - position : position
    const behind = direction > 0 ? position : largest - position
    const share = Math.min(turnShareAt(ahead), turnShareAt(behind)) * budgetShareAt(budget - spent)
    const step = autoplaySpeed * share * time
    if (step >= ahead) {
      position = direction > 0 ? largest : 0
      direction = direction > 0 ? -1 : 1
    } else {
      position += direction * step
    }
  }
  return { position, direction, spent }
}

/**
 * What holds the movement. A hover ends by itself, and the movement then waits
 * `resumeDelay`; manual input and keyboard focus end the movement for this
 * appearance of the rail. `spent` is the motion time of this appearance: it
 * returns to 0 when the rail comes back on the screen.
 */
export type AutoplayState = Readonly<{
  hovered: boolean
  hidden: boolean
  offscreen: boolean
  overflows: boolean
  lessMotion: boolean
  spent: number
  /** The time of the end of a hover or of the start, from which `resumeDelay` counts; null when none waits. */
  lastActivity: number | null
}>

export type AutoplayEvent =
  | Readonly<{ type: 'keyboardFocus' }>
  | Readonly<{ type: 'manualInput' }>
  | Readonly<{ type: 'moved'; spent: number }>
  | Readonly<{ type: 'hover'; over: boolean; at: number }>
  | Readonly<{ type: 'visibility'; hidden: boolean }>
  | Readonly<{ type: 'onscreen'; onscreen: boolean }>
  | Readonly<{ type: 'overflow'; overflows: boolean }>
  | Readonly<{ type: 'motionPreference'; lessMotion: boolean }>

/** The first state. `startAt` is the time from which the start delay counts. */
export function initialAutoplayState(
  lessMotion: boolean,
  startAt: number,
  startDelay: number,
): AutoplayState {
  return {
    hovered: false,
    hidden: false,
    offscreen: true,
    overflows: false,
    lessMotion,
    spent: 0,
    lastActivity: startAt - resumeDelay + startDelay,
  }
}

export function autoplayStateAfter(state: AutoplayState, event: AutoplayEvent): AutoplayState {
  switch (event.type) {
    case 'keyboardFocus':
    case 'manualInput':
      return { ...state, spent: motionBudget }
    case 'moved':
      return { ...state, spent: Math.min(motionBudget, event.spent) }
    case 'hover':
      return event.over
        ? { ...state, hovered: true }
        : { ...state, hovered: false, lastActivity: event.at }
    case 'visibility':
      return { ...state, hidden: event.hidden }
    case 'onscreen':
      if (!event.onscreen) return { ...state, offscreen: true }
      return state.offscreen ? { ...state, offscreen: false, spent: 0 } : state
    case 'overflow':
      return { ...state, overflows: event.overflows }
    case 'motionPreference':
      return { ...state, lessMotion: event.lessMotion }
  }
}

/** True when nothing but the wait after a hover or the start delay holds the movement. */
function isEligible(state: AutoplayState): boolean {
  return (
    !state.lessMotion &&
    !state.hovered &&
    !state.hidden &&
    !state.offscreen &&
    state.overflows &&
    state.spent < motionBudget
  )
}

/** True when the row moves at `now`. */
export function isAutoplayRunning(state: AutoplayState, now: number): boolean {
  if (!isEligible(state)) return false
  return state.lastActivity === null || now - state.lastActivity >= resumeDelay
}

/**
 * The time when an eligible row that waits starts to move, so the caller sets
 * one timer and does no work in between; null when the row moves already or
 * when a cause other than the wait holds it.
 */
export function autoplayResumeTime(state: AutoplayState, now: number): number | null {
  if (!isEligible(state) || state.lastActivity === null) return null
  const resumeAt = state.lastActivity + resumeDelay
  return resumeAt > now ? resumeAt : null
}
