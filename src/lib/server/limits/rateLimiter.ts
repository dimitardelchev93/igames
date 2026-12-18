import 'server-only'

import type { Clock } from '../clock'

/**
 * A sliding-window counter in memory: at most `limit` events for one key in
 * `windowMs`. The server is one instance, so memory is enough; a restart
 * clears the counts. The number of keys is capped, so many addresses cannot
 * fill the memory.
 */
export type RateLimiter = Readonly<{
  check: (key: string) => RateLimitDecision
  record: (key: string) => void
  take: (key: string) => RateLimitTake
  clear: (key: string) => void
}>

type RateLimitRefusal = Readonly<{ allowed: false; retryAfterSeconds: number }>

export type RateLimitDecision = Readonly<{ allowed: true }> | RateLimitRefusal

/**
 * The result of `take`: a refusal, or one recorded event with a `release`
 * that removes that event again when the step it counted is not a failure.
 */
export type RateLimitTake = Readonly<{ allowed: true; release: () => void }> | RateLimitRefusal

type RateLimitEvent = Readonly<{ time: number }>

const DEFAULT_MAXIMUM_KEYS = 10_000

export function createRateLimiter(options: {
  limit: number
  windowMs: number
  clock: Clock
  maximumKeys?: number
}): RateLimiter {
  const maximumKeys = options.maximumKeys ?? DEFAULT_MAXIMUM_KEYS
  /**
   * Each event is its own object, so a release removes exactly the event of
   * its take, also when another event has the same time.
   */
  const eventsByKey = new Map<string, RateLimitEvent[]>()

  function recentEvents(key: string, now: number): RateLimitEvent[] {
    const windowStart = now - options.windowMs
    const events = (eventsByKey.get(key) ?? []).filter((event) => event.time > windowStart)
    if (events.length === 0) {
      eventsByKey.delete(key)
    } else {
      eventsByKey.set(key, events)
    }
    return events
  }

  function removeOldestKeys(now: number): void {
    for (const key of [...eventsByKey.keys()]) {
      recentEvents(key, now)
    }
    while (eventsByKey.size >= maximumKeys) {
      const oldestKey = eventsByKey.keys().next().value
      if (oldestKey === undefined) {
        return
      }
      eventsByKey.delete(oldestKey)
    }
  }

  function check(key: string): RateLimitDecision {
    const now = options.clock()
    const events = recentEvents(key, now)
    const oldest = events[0]
    if (events.length < options.limit || oldest === undefined) {
      return { allowed: true }
    }
    const retryAfterMs = oldest.time + options.windowMs - now
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)) }
  }

  function record(key: string): RateLimitEvent {
    const now = options.clock()
    if (!eventsByKey.has(key) && eventsByKey.size >= maximumKeys) {
      removeOldestKeys(now)
    }
    const event = { time: now }
    eventsByKey.set(key, [...recentEvents(key, now), event])
    return event
  }

  function release(key: string, event: RateLimitEvent): void {
    const remaining = (eventsByKey.get(key) ?? []).filter((recorded) => recorded !== event)
    if (remaining.length === 0) {
      eventsByKey.delete(key)
    } else {
      eventsByKey.set(key, remaining)
    }
  }

  /**
   * Checks and records in one synchronous step. Parallel requests run their
   * checks one after another, so each one sees the events of the others even
   * when their slow work (a password hash) has not ended yet.
   */
  function take(key: string): RateLimitTake {
    const decision = check(key)
    if (!decision.allowed) {
      return decision
    }
    const event = record(key)
    return { allowed: true, release: () => release(key, event) }
  }

  return {
    check,
    record: (key) => {
      record(key)
    },
    take,
    clear: (key) => {
      eventsByKey.delete(key)
    },
  }
}
