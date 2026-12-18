import type { AccountApiResult } from '../accountClient'
import { noAnswerInTime, requestWithinTimeLimit } from '../requestTimeLimits'

const answered: AccountApiResult<string> = { ok: true, data: 'answer' }

beforeEach(() => {
  jest.useFakeTimers()
})

afterEach(() => {
  jest.useRealTimers()
})

describe('requestWithinTimeLimit', () => {
  it('gives the answer of a request that ends in time and clears its timer', async () => {
    const result = await requestWithinTimeLimit(() => Promise.resolve(answered), 1_000)

    expect(result).toBe(answered)
    expect(jest.getTimerCount()).toBe(0)
  })

  it('ends a request that never answers with a network error and cancels it', async () => {
    let requestSignal: AbortSignal | undefined
    const result = requestWithinTimeLimit((options) => {
      requestSignal = options.signal
      return new Promise<AccountApiResult<string>>(() => undefined)
    }, 1_000)

    await jest.advanceTimersByTimeAsync(999)
    expect(requestSignal?.aborted).toBe(false)
    await jest.advanceTimersByTimeAsync(1)

    await expect(result).resolves.toBe(noAnswerInTime)
    expect(requestSignal?.aborted).toBe(true)
  })

  it('cancels the request when the signal of the caller aborts', () => {
    const caller = new AbortController()
    let requestSignal: AbortSignal | undefined
    void requestWithinTimeLimit(
      (options) => {
        requestSignal = options.signal
        return new Promise<AccountApiResult<string>>(() => undefined)
      },
      1_000,
      caller.signal,
    )

    caller.abort()

    expect(requestSignal?.aborted).toBe(true)
  })

  it('starts a request already cancelled when the signal of the caller has aborted', () => {
    const caller = new AbortController()
    caller.abort()
    let requestSignal: AbortSignal | undefined
    void requestWithinTimeLimit(
      (options) => {
        requestSignal = options.signal
        return Promise.resolve(answered)
      },
      1_000,
      caller.signal,
    )

    expect(requestSignal?.aborted).toBe(true)
  })
})
