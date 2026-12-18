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
  clear: (key: string) => void
}>

export type RateLimitDecision =
  Readonly<{ allowed: true }> | Readonly<{ allowed: false; retryAfterSeconds: number }>

const DEFAULT_MAXIMUM_KEYS = 10_000

export function createRateLimiter(options: {
  limit: number
  windowMs: number
  clock: Clock
  maximumKeys?: number
}): RateLimiter {
  const maximumKeys = options.maximumKeys ?? DEFAULT_MAXIMUM_KEYS
  const eventsByKey = new Map<string, number[]>()

  function recentEvents(key: string, now: number): number[] {
    const windowStart = now - options.windowMs
    const events = (eventsByKey.get(key) ?? []).filter((time) => time > windowStart)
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
    const retryAfterMs = oldest + options.windowMs - now
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)) }
  }

  function record(key: string): void {
    const now = options.clock()
    if (!eventsByKey.has(key) && eventsByKey.size >= maximumKeys) {
      removeOldestKeys(now)
    }
    eventsByKey.set(key, [...recentEvents(key, now), now])
  }

  return {
    check,
    record,
    clear: (key) => {
      eventsByKey.delete(key)
    },
  }
}
