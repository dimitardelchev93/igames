import {
  autoplayMotionAfter,
  autoplayResumeTime,
  autoplaySpeed,
  autoplayStateAfter,
  budgetShareAt,
  initialAutoplayState,
  isAutoplayRunning,
  longestFrame,
  motionBudget,
  resumeDelay,
  stopTime,
  turnDistance,
  turnShareAt,
  type AutoplayEvent,
  type AutoplayMotion,
  type AutoplayState,
} from '../railAutoplay'

describe('autoplay speed', () => {
  it('cruises at 12 to 16 CSS px for each second', () => {
    expect(autoplaySpeed * 1000).toBeGreaterThanOrEqual(12)
    expect(autoplaySpeed * 1000).toBeLessThanOrEqual(16)
    const after = autoplayMotionAfter({ position: 500, direction: 1, spent: 0 }, 40, 2000)
    expect(after.position - 500).toBeCloseTo(autoplaySpeed * 40, 6)
  })

  it('slows down smoothly toward an end', () => {
    expect(turnShareAt(turnDistance)).toBe(1)
    expect(turnShareAt(turnDistance * 2)).toBe(1)
    expect(turnShareAt(0)).toBeCloseTo(0.15, 6)
    const shares = Array.from({ length: 13 }, (_, index) =>
      turnShareAt((turnDistance * index) / 12),
    )
    shares.slice(1).forEach((share, index) => expect(share).toBeGreaterThan(shares[index] ?? 0))
  })
})

describe('autoplayMotionAfter', () => {
  function run(motion: AutoplayMotion, largest: number, frames: number, frame = 16) {
    const path: AutoplayMotion[] = [motion]
    for (let index = 0; index < frames; index += 1) {
      path.push(autoplayMotionAfter(path.at(-1) ?? motion, frame, largest, Infinity))
    }
    return path
  }

  it('turns in a few seconds, so the row never looks stuck at an end', () => {
    const path = run({ position: 1000, direction: 1, spent: 0 }, 1000, 1000)
    const back = path.findIndex((motion) => motion.position < 1000 - turnDistance)
    expect(back * 16).toBeGreaterThan(1000)
    expect(back * 16).toBeLessThan(3000)
  })

  it('turns at each end with no jump and never leaves the range', () => {
    const largest = 120
    const path = run({ position: 0, direction: 1, spent: 0 }, largest, 3000)
    const turns = path.filter(
      (motion, index) => index > 0 && motion.direction !== path[index - 1]?.direction,
    )
    expect(turns.length).toBeGreaterThanOrEqual(2)
    for (const motion of path) {
      expect(motion.position).toBeGreaterThanOrEqual(0)
      expect(motion.position).toBeLessThanOrEqual(largest)
    }
    const steps = path
      .slice(1)
      .map((motion, index) => motion.position - (path[index]?.position ?? 0))
    expect(Math.max(...steps.map(Math.abs))).toBeLessThanOrEqual(autoplaySpeed * 16 + 1e-9)
  })

  it('moves slowly near an end and at cruising speed in the middle', () => {
    const nearEnd = autoplayMotionAfter({ position: 1999, direction: 1, spent: 0 }, 16, 2000)
    const middle = autoplayMotionAfter({ position: 1000, direction: 1, spent: 0 }, 16, 2000)
    expect(nearEnd.position - 1999).toBeLessThan((middle.position - 1000) / 2)
  })

  it('counts a late frame as a short one, so the row never jumps', () => {
    const after = autoplayMotionAfter({ position: 1000, direction: -1, spent: 0 }, 10_000, 2000)
    expect(1000 - after.position).toBeCloseTo(autoplaySpeed * longestFrame, 6)
  })

  it('has no motion when everything fits', () => {
    expect(autoplayMotionAfter({ position: 0, direction: 1, spent: 0 }, 16, 0)).toEqual({
      position: 0,
      direction: 1,
      spent: 0,
    })
  })
})

describe('the motion budget', () => {
  function runFor(time: number, frame = 16) {
    let motion: AutoplayMotion = { position: 0, direction: 1, spent: 0 }
    const path: AutoplayMotion[] = [motion]
    for (let elapsed = 0; elapsed < time; elapsed += frame) {
      motion = autoplayMotionAfter(motion, frame, 5000)
      path.push(motion)
    }
    return path
  }

  it('counts motion time and stops at the budget, with no motion after it', () => {
    const path = runFor(motionBudget + 3000)
    const last = path.at(-1)
    expect(last?.spent).toBe(motionBudget)
    const atBudget = path.find((motion) => motion.spent === motionBudget)
    expect(last?.position).toBe(atBudget?.position)
    expect(last?.position).toBeGreaterThan(autoplaySpeed * (motionBudget - stopTime))
    expect(last?.position).toBeLessThan(autoplaySpeed * motionBudget)
  })

  it('slows down evenly to a stop in the last part of the budget', () => {
    expect(budgetShareAt(stopTime)).toBe(1)
    expect(budgetShareAt(0)).toBe(0)
    const path = runFor(motionBudget)
    const steps = path
      .slice(1)
      .map((motion, index) => motion.position - (path[index]?.position ?? 0))
    const lastSteps = steps.slice(-Math.round(stopTime / 16))
    lastSteps
      .slice(1)
      .forEach((step, index) => expect(step).toBeLessThanOrEqual(lastSteps[index] ?? 0))
    expect(lastSteps.at(-1)).toBeLessThan(autoplaySpeed * 16 * 0.2)
  })
})

describe('the autoplay rules', () => {
  const start = 1000
  const startDelay = 1500

  function visible(lessMotion = false): AutoplayState {
    return [
      { type: 'onscreen', onscreen: true },
      { type: 'overflow', overflows: true },
    ].reduce<AutoplayState>(
      (state, event) => autoplayStateAfter(state, event as AutoplayEvent),
      initialAutoplayState(lessMotion, start, startDelay),
    )
  }

  it('starts after the start delay when the rail overflows and shows', () => {
    const state = visible()
    expect(isAutoplayRunning(state, start + startDelay - 1)).toBe(false)
    expect(autoplayResumeTime(state, start)).toBe(start + startDelay)
    expect(isAutoplayRunning(state, start + startDelay)).toBe(true)
    expect(autoplayResumeTime(state, start + startDelay)).toBeNull()
  })

  it.each<[string, AutoplayEvent]>([
    ['all tiles fit', { type: 'overflow', overflows: false }],
    ['the rail is off the screen', { type: 'onscreen', onscreen: false }],
    ['the tab is hidden', { type: 'visibility', hidden: true }],
    ['a mouse is over the rail', { type: 'hover', over: true, at: 9000 }],
  ])('does not move while %s, and needs no timer then', (_, event) => {
    const state = autoplayStateAfter(visible(), event)
    expect(isAutoplayRunning(state, 20_000)).toBe(false)
    expect(autoplayResumeTime(state, 20_000)).toBeNull()
  })

  it('resumes five seconds after a hover ends, inside the same budget', () => {
    const moved = autoplayStateAfter(visible(), { type: 'moved', spent: 3000 })
    const hovered = autoplayStateAfter(moved, { type: 'hover', over: true, at: 10_000 })
    expect(isAutoplayRunning(hovered, 60_000)).toBe(false)
    const left = autoplayStateAfter(hovered, { type: 'hover', over: false, at: 20_000 })
    expect(isAutoplayRunning(left, 20_000 + resumeDelay - 1)).toBe(false)
    expect(autoplayResumeTime(left, 20_000)).toBe(20_000 + resumeDelay)
    expect(isAutoplayRunning(left, 20_000 + resumeDelay)).toBe(true)
    expect(left.spent).toBe(3000)
  })

  it('stops for good when the budget is spent, and needs no timer then', () => {
    const spent = autoplayStateAfter(visible(), { type: 'moved', spent: motionBudget })
    expect(isAutoplayRunning(spent, 1_000_000)).toBe(false)
    expect(autoplayResumeTime(spent, 1_000_000)).toBeNull()
    const hoverEnded = [
      { type: 'hover', over: true, at: 0 },
      { type: 'hover', over: false, at: 10_000 },
    ].reduce<AutoplayState>(
      (state, event) => autoplayStateAfter(state, event as AutoplayEvent),
      spent,
    )
    expect(isAutoplayRunning(hoverEnded, 1_000_000)).toBe(false)
  })

  it.each<[string, AutoplayEvent]>([
    ['manual input', { type: 'manualInput' }],
    ['keyboard focus', { type: 'keyboardFocus' }],
  ])('ends the motion of this appearance after %s', (_, event) => {
    const state = autoplayStateAfter(visible(), event)
    expect(isAutoplayRunning(state, 1_000_000)).toBe(false)
    expect(autoplayResumeTime(state, 1_000_000)).toBeNull()
  })

  it('gets a new budget when the rail comes back on the screen', () => {
    const spent = autoplayStateAfter(visible(), { type: 'manualInput' })
    const away = autoplayStateAfter(spent, { type: 'onscreen', onscreen: false })
    const back = autoplayStateAfter(away, { type: 'onscreen', onscreen: true })
    expect(back.spent).toBe(0)
    expect(isAutoplayRunning(back, 1_000_000)).toBe(true)
    expect(autoplayStateAfter(spent, { type: 'onscreen', onscreen: true }).spent).toBe(motionBudget)
  })

  it('never moves with the reduced motion preference', () => {
    expect(isAutoplayRunning(visible(true), 1_000_000)).toBe(false)
    expect(autoplayResumeTime(visible(true), start)).toBeNull()
    const changed = autoplayStateAfter(visible(), { type: 'motionPreference', lessMotion: true })
    expect(isAutoplayRunning(changed, 1_000_000)).toBe(false)
  })
})
