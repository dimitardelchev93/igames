import {
  coastDistanceOf,
  coastHasEnded,
  coastPositionAt,
  coastThreshold,
  coastTimeConstant,
  glideDurationOf,
  glidePositionAt,
  longestGlide,
  oneStepFrom,
  releaseSpeedOf,
  restingPositionOf,
  shortestGlide,
  topSpeed,
} from '../railMotion'

describe('releaseSpeedOf', () => {
  it('measures the change of position over the last 100 ms', () => {
    const samples = [
      { time: 0, position: 0 },
      { time: 900, position: 100 },
      { time: 950, position: 150 },
      { time: 1000, position: 250 },
    ]
    expect(releaseSpeedOf(samples, 1000)).toBe(1.5)
  })

  it('gives no speed when the pointer rested before the release', () => {
    const samples = [
      { time: 0, position: 0 },
      { time: 50, position: 200 },
    ]
    expect(releaseSpeedOf(samples, 50 + 41)).toBe(0)
    expect(releaseSpeedOf(samples, 50 + 40)).toBe(4)
  })

  it('gives no speed for one sample or a span too short to measure', () => {
    expect(releaseSpeedOf([], 0)).toBe(0)
    expect(releaseSpeedOf([{ time: 10, position: 5 }], 10)).toBe(0)
    expect(
      releaseSpeedOf(
        [
          { time: 10, position: 0 },
          { time: 14, position: 40 },
        ],
        14,
      ),
    ).toBe(0)
  })

  it('keeps the direction and limits the speed', () => {
    const samples = [
      { time: 0, position: 1000 },
      { time: 20, position: 0 },
    ]
    expect(releaseSpeedOf(samples, 20)).toBe(-topSpeed)
  })
})

describe('the coast', () => {
  it('travels the speed multiplied by the time constant, and nothing below the threshold', () => {
    expect(coastDistanceOf(2)).toBe(2 * coastTimeConstant)
    expect(coastDistanceOf(-1)).toBe(-coastTimeConstant)
    expect(coastDistanceOf(coastThreshold / 2)).toBe(0)
  })

  it('starts at the release position with the release speed and slows down at each step', () => {
    const start = 300
    const speed = 1.2
    expect(coastPositionAt(start, speed, 0)).toBe(start)
    const firstStep = coastPositionAt(start, speed, 1) - start
    expect(firstStep).toBeCloseTo(speed, 2)

    const steps = [0, 100, 200, 300, 400, 500].map(
      (time) => coastPositionAt(start, speed, time + 100) - coastPositionAt(start, speed, time),
    )
    steps.slice(1).forEach((step, index) => expect(step).toBeLessThan(steps[index] ?? 0))
    expect(coastPositionAt(start, speed, 10_000)).toBeCloseTo(start + speed * coastTimeConstant, 6)
  })

  it('ends when less than half a pixel is left', () => {
    expect(coastHasEnded(0, 0)).toBe(true)
    expect(coastHasEnded(2, 0)).toBe(false)
    const end = coastTimeConstant * Math.log((2 * coastTimeConstant) / 0.5)
    expect(coastHasEnded(2, end - 1)).toBe(false)
    expect(coastHasEnded(2, end + 1)).toBe(true)
  })
})

describe('restingPositionOf', () => {
  const targets = [0, 208, 416, 624]

  it('picks the position nearest to where the coast would end', () => {
    expect(restingPositionOf(targets, 90, 0)).toBe(0)
    expect(restingPositionOf(targets, 120, 0)).toBe(208)
    expect(restingPositionOf(targets, 120, 0.9)).toBe(416)
    expect(restingPositionOf(targets, 500, -1)).toBe(208)
  })

  it('never takes a flick back against its own direction', () => {
    expect(restingPositionOf(targets, 210, 0.3)).toBe(416)
    expect(restingPositionOf(targets, 206, -0.3)).toBe(0)
    expect(restingPositionOf(targets, 210, 0.29)).toBe(208)
  })

  it('stays on the last position when a flick has nowhere further to go', () => {
    expect(restingPositionOf(targets, 624, 2)).toBe(624)
    expect(restingPositionOf(targets, 0, -2)).toBe(0)
  })

  it('has no resting position without targets', () => {
    expect(restingPositionOf([], 100, 1)).toBeUndefined()
  })
})

describe('oneStepFrom', () => {
  const targets = [0, 800, 1600, 2400]

  it('keeps the position nearest to the start of the drag and its two neighbours', () => {
    expect(oneStepFrom(targets, 790)).toEqual([0, 800, 1600])
    expect(oneStepFrom(targets, 0)).toEqual([0, 800])
    expect(oneStepFrom(targets, 2400)).toEqual([1600, 2400])
    expect(oneStepFrom([], 100)).toEqual([])
  })

  it('stops a fast flick at the next position', () => {
    expect(restingPositionOf(oneStepFrom(targets, 0), 300, topSpeed)).toBe(800)
    expect(restingPositionOf(targets, 300, topSpeed)).toBe(2400)
  })
})

describe('the glide', () => {
  it('takes longer for a longer distance, within its limits', () => {
    expect(glideDurationOf(0)).toBe(shortestGlide)
    expect(glideDurationOf(-200)).toBe(shortestGlide + 100)
    expect(glideDurationOf(5000)).toBe(longestGlide)
  })

  it('starts at the release position and rests exactly on the target', () => {
    expect(glidePositionAt(100, 208, 0.5, 300, 0)).toBe(100)
    expect(glidePositionAt(100, 208, 0.5, 300, 300)).toBe(208)
    expect(glidePositionAt(100, 208, 0.5, 300, 900)).toBe(208)
    expect(glidePositionAt(100, 208, 0.5, 0, 0)).toBe(208)
  })

  it('continues the motion of the hand and never passes the target', () => {
    const path = (speed: number) =>
      Array.from({ length: 31 }, (_, step) => glidePositionAt(100, 208, speed, 300, step * 10))
    for (const speed of [0, 0.2, 1, topSpeed]) {
      const positions = path(speed)
      positions.slice(1).forEach((position, index) => {
        expect(position).toBeGreaterThanOrEqual(positions[index] ?? 0)
        expect(position).toBeLessThanOrEqual(208)
      })
    }
    const handSpeed = 0.2
    const firstStep = glidePositionAt(100, 208, handSpeed, 300, 1) - 100
    expect(firstStep).toBeCloseTo(handSpeed, 1)
  })

  it('does not use a speed away from the target', () => {
    expect(glidePositionAt(100, 208, -2, 300, 1)).toBeGreaterThanOrEqual(100)
    expect(glidePositionAt(100, 208, -2, 300, 150)).toBe(glidePositionAt(100, 208, 0, 300, 150))
  })
})
