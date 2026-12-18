import type { AccountApiResult } from './accountClient'

/**
 * The longest wait for each kind of account request. The account API
 * answers in well under a second, so a request past its limit is treated as
 * lost: the page stops waiting, cancels it and offers Retry. A sign-in and a
 * registration have no limit of their own, because their answer can wait for
 * the password hash queue of the server.
 */
export const SESSION_CHECK_TIME_LIMIT_MS = 8_000
export const PRIVATE_READ_TIME_LIMIT_MS = 10_000
export const PRIVATE_WRITE_TIME_LIMIT_MS = 10_000

/** The result of a request that had no answer within its limit. */
export const noAnswerInTime = Object.freeze({
  ok: false,
  error: Object.freeze({
    code: 'network_error',
    message: 'The server sent no answer in time.',
    status: 0,
  }),
} as const satisfies AccountApiResult<never>)

/**
 * Runs one request with its own abort signal, which also follows `signal`.
 * After `limitMs` the request is cancelled and the result is a network error,
 * also when the request itself never ends.
 */
export function requestWithinTimeLimit<Data>(
  request: (options: { signal: AbortSignal }) => Promise<AccountApiResult<Data>>,
  limitMs: number,
  signal?: AbortSignal,
): Promise<AccountApiResult<Data>> {
  const controller = new AbortController()
  const abort = () => controller.abort()
  if (signal?.aborted) {
    controller.abort()
  } else {
    signal?.addEventListener('abort', abort, { once: true })
  }
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeLimit = new Promise<AccountApiResult<Data>>((resolve) => {
    timer = setTimeout(() => {
      controller.abort()
      resolve(noAnswerInTime)
    }, limitMs)
  })
  return Promise.race([request({ signal: controller.signal }), timeLimit]).finally(() => {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
  })
}
