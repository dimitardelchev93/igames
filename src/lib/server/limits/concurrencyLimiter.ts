import 'server-only'

/**
 * Runs at most `maximumRunning` tasks at the same time and keeps at most
 * `maximumWaiting` more in a queue. A task over that capacity is refused at
 * once, so a burst of sign-ins cannot fill the memory of the server.
 */
export type ConcurrencyLimiter = Readonly<{
  run: <Result>(task: () => Promise<Result>) => Promise<LimitedResult<Result>>
  load: () => Readonly<{ running: number; waiting: number }>
}>

export type LimitedResult<Result> =
  Readonly<{ accepted: true; value: Result }> | Readonly<{ accepted: false }>

export function createConcurrencyLimiter(options: {
  maximumRunning: number
  maximumWaiting: number
}): ConcurrencyLimiter {
  let running = 0
  const waiting: Array<() => void> = []

  /**
   * A finished task hands its slot straight to the next waiting task, so no
   * new task can take the slot in between and pass the limit.
   */
  function releaseSlot(): void {
    const next = waiting.shift()
    if (next) {
      next()
    } else {
      running -= 1
    }
  }

  async function run<Result>(task: () => Promise<Result>): Promise<LimitedResult<Result>> {
    if (running < options.maximumRunning) {
      running += 1
    } else if (waiting.length < options.maximumWaiting) {
      await new Promise<void>((resolve) => waiting.push(resolve))
    } else {
      return { accepted: false }
    }
    try {
      return { accepted: true, value: await task() }
    } finally {
      releaseSlot()
    }
  }

  return {
    run,
    load: () => ({ running, waiting: waiting.length }),
  }
}
