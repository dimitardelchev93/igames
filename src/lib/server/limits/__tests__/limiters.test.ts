/**
 * @jest-environment node
 */
import { createConcurrencyLimiter } from '../concurrencyLimiter'
import { createRateLimiter } from '../rateLimiter'

describe('createConcurrencyLimiter', () => {
  it('runs at most two tasks at a time, queues eight and refuses the eleventh', async () => {
    const limiter = createConcurrencyLimiter({ maximumRunning: 2, maximumWaiting: 8 })
    let running = 0
    let highestRunning = 0
    const releases: Array<() => void> = []
    const task = () =>
      new Promise<string>((resolve) => {
        running += 1
        highestRunning = Math.max(highestRunning, running)
        releases.push(() => {
          running -= 1
          resolve('done')
        })
      })

    const results = Array.from({ length: 11 }, () => limiter.run(task))
    await Promise.resolve()

    expect(limiter.load()).toEqual({ running: 2, waiting: 8 })
    expect(await results[10]).toEqual({ accepted: false })
    while (releases.length > 0) {
      releases.shift()?.()
      await new Promise((resolve) => setImmediate(resolve))
    }
    const settled = await Promise.all(results.slice(0, 10))
    expect(settled.every((result) => result.accepted)).toBe(true)
    expect(highestRunning).toBe(2)
    expect(limiter.load()).toEqual({ running: 0, waiting: 0 })
  })

  it('frees the slot of a task that fails', async () => {
    const limiter = createConcurrencyLimiter({ maximumRunning: 1, maximumWaiting: 0 })

    await expect(limiter.run(() => Promise.reject(new Error('fault')))).rejects.toThrow('fault')
    expect(await limiter.run(() => Promise.resolve(1))).toEqual({ accepted: true, value: 1 })
  })
})

describe('createRateLimiter', () => {
  function limiterAt(clock: { now: number }) {
    return createRateLimiter({ limit: 3, windowMs: 60_000, clock: () => clock.now, maximumKeys: 2 })
  }

  it('allows the limit within the window, then gives the seconds to wait', () => {
    const clock = { now: 1_000_000 }
    const limiter = limiterAt(clock)
    for (let event = 0; event < 3; event += 1) {
      expect(limiter.check('address')).toEqual({ allowed: true })
      limiter.record('address')
      clock.now += 10_000
    }

    expect(limiter.check('address')).toEqual({ allowed: false, retryAfterSeconds: 30 })
    clock.now += 30_000
    expect(limiter.check('address')).toEqual({ allowed: true })
  })

  it('keeps keys apart, clears one key and caps the number of keys', () => {
    const clock = { now: 0 }
    const limiter = limiterAt(clock)
    for (let event = 0; event < 3; event += 1) {
      limiter.record('first')
    }

    expect(limiter.check('second')).toEqual({ allowed: true })
    limiter.clear('first')
    expect(limiter.check('first')).toEqual({ allowed: true })

    for (let event = 0; event < 3; event += 1) {
      limiter.record('a')
      limiter.record('b')
    }
    limiter.record('c')
    expect(limiter.check('a')).toEqual({ allowed: true })
  })

  it('takes a try in one step, so takes in a row stop at the limit with no record between them', () => {
    const clock = { now: 1_000_000 }
    const limiter = limiterAt(clock)

    const takes = Array.from({ length: 4 }, () => limiter.take('address'))

    expect(takes.map((take) => take.allowed)).toEqual([true, true, true, false])
    expect(takes[3]).toEqual({ allowed: false, retryAfterSeconds: 60 })
  })

  it('releases only the event of its own take, and only one time', () => {
    const clock = { now: 1_000_000 }
    const limiter = limiterAt(clock)
    const first = limiter.take('address')
    clock.now += 10_000
    limiter.take('address')
    limiter.take('address')

    if (!first.allowed) {
      throw new Error('The first take must be allowed.')
    }
    first.release()
    first.release()

    expect(limiter.check('address')).toEqual({ allowed: true })
    limiter.record('address')
    expect(limiter.check('address')).toEqual({ allowed: false, retryAfterSeconds: 60 })
  })

  it('ignores a release after the key was cleared', () => {
    const clock = { now: 1_000_000 }
    const limiter = limiterAt(clock)
    const taken = limiter.take('address')
    limiter.clear('address')
    limiter.record('address')
    limiter.record('address')
    limiter.record('address')

    if (taken.allowed) {
      taken.release()
    }

    expect(limiter.check('address')).toEqual({ allowed: false, retryAfterSeconds: 60 })
  })
})
