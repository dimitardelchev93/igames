import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { resetAccountRuntimeForTests } from '@/lib/server/runtime/accountRuntime'
import { TEST_START_TIME } from '@/lib/server/__tests__/testTime'

/**
 * Helpers of the account handler tests. Each value here is a synthetic test
 * value: the secret, the origin, the addresses and the passwords are not
 * used anywhere else.
 */
export const TEST_ORIGIN = 'http://localhost:3382'
export const TEST_SECRET = Buffer.from('test-only-secret-never-used-in-production').toString(
  'base64',
)

export type TestClock = { now: number; advance: (milliseconds: number) => void }

export function createTestClock(start = TEST_START_TIME): TestClock {
  const clock = {
    now: start,
    advance: (milliseconds: number) => {
      clock.now += milliseconds
    },
  }
  return clock
}

export function createDataDirectory(): string {
  return mkdtempSync(join(tmpdir(), 'igames-accounts-test-'))
}

export function removeDataDirectory(directory: string): void {
  rmSync(directory, { recursive: true, force: true })
}

export function accountsOnEnvironment(dataDirectory: string, extra: Record<string, string> = {}) {
  return {
    IGAMES_ACCOUNTS: 'on',
    AUTH_SECRET: TEST_SECRET,
    IGAMES_DATA_DIR: dataDirectory,
    IGAMES_PUBLIC_ORIGIN: TEST_ORIGIN,
    ...extra,
  }
}

export async function startTestAccounts(options: {
  environment: Record<string, string | undefined>
  clock?: TestClock
  knownGameIds?: readonly string[]
}): Promise<void> {
  const clock = options.clock ?? createTestClock()
  const known = new Set(options.knownGameIds ?? [])
  await resetAccountRuntimeForTests({
    environment: options.environment,
    clock: () => clock.now,
    isKnownGameId: (gameId) => Promise.resolve(known.has(gameId)),
  })
}

export type TestRequestOptions = Readonly<{
  body?: unknown
  rawBody?: string
  contentType?: string | null
  cookie?: string | null
  address?: string
  headers?: Record<string, string | null>
}>

/**
 * A request as the page sends it: same origin, with the custom header and
 * `Sec-Fetch-Site: same-origin`. `headers` replaces or (with null) removes a
 * header, so a test can build a request of another site.
 */
export function apiRequest(
  method: string,
  path: string,
  options: TestRequestOptions = {},
): Request {
  const headers = new Headers({
    Origin: TEST_ORIGIN,
    'Sec-Fetch-Site': 'same-origin',
    'X-IGames-Request': '1',
    'X-Forwarded-For': options.address ?? '203.0.113.10',
  })
  const body =
    options.rawBody ?? (options.body === undefined ? undefined : JSON.stringify(options.body))
  if (body !== undefined && options.contentType !== null) {
    headers.set('Content-Type', options.contentType ?? 'application/json')
  }
  if (options.cookie) {
    headers.set('Cookie', options.cookie)
  }
  for (const [name, value] of Object.entries(options.headers ?? {})) {
    if (value === null) {
      headers.delete(name)
    } else {
      headers.set(name, value)
    }
  }
  return new Request(`${TEST_ORIGIN}${path}`, { method, headers, body })
}

export function routeContext<Params extends Record<string, string>>(params: Params) {
  return { params: Promise.resolve(params) }
}

export const NO_PARAMS = routeContext({})

/** The `name=value` part of each `Set-Cookie` header, for the next request. */
export function cookieHeaderFrom(response: Response): string {
  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(';')[0])
    .filter((pair): pair is string => pair !== undefined && !pair.endsWith('='))
    .join('; ')
}

export async function readJson(response: Response): Promise<unknown> {
  return (await response.json()) as unknown
}

/**
 * Sends each console line of the code under test into `lines` and keeps it
 * out of the test output. A log check then reads the lines that a run wrote.
 */
export function captureConsoleLines(lines: string[]): void {
  for (const method of ['info', 'warn', 'error', 'log'] as const) {
    jest.spyOn(console, method).mockImplementation((...parts: unknown[]) => {
      lines.push(parts.map(String).join(' '))
    })
  }
}
