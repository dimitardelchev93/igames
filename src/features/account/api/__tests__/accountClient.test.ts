/**
 * @jest-environment node
 */
import {
  deleteAccount,
  hasAccountSessionHint,
  listFavouriteGameIds,
  markNotificationRead,
  readAccountSession,
  removeFavouriteGame,
  saveFavouriteGame,
  signInAccount,
  signOutAccount,
} from '../accountClient'

const fetchMock = jest.fn<Promise<Response>, [string, RequestInit]>()

beforeEach(() => {
  fetchMock.mockReset()
  global.fetch = fetchMock as unknown as typeof fetch
})

function answer(status: number, body?: unknown): Response {
  return body === undefined ? new Response(null, { status }) : Response.json(body, { status })
}

function sentRequest(index = 0): { path: string; init: RequestInit; headers: Headers } {
  const [path, init] = fetchMock.mock.calls[index] ?? ['', {}]
  return { path, init, headers: new Headers(init.headers) }
}

const SUMMARY = {
  alias: 'lucky-star',
  initials: 'LS',
  level: 0,
  progressPercent: 0,
  nextRewardFreeSpins: null,
  unreadRewards: 0,
  unreadNotifications: 0,
}

describe('requests', () => {
  it('reads the session with GET, the same-origin cookie and no cache, and no write header', async () => {
    fetchMock.mockResolvedValue(answer(200, { accounts: 'on', account: null }))

    const result = await readAccountSession()
    const { path, init, headers } = sentRequest()

    expect(result).toEqual({ ok: true, data: { accounts: 'on', account: null } })
    expect(path).toBe('/api/account/session')
    expect(init).toMatchObject({ method: 'GET', credentials: 'same-origin', cache: 'no-store' })
    expect(headers.has('X-IGames-Request')).toBe(false)
  })

  it('sends a write with the custom header and a JSON body', async () => {
    fetchMock.mockResolvedValue(answer(200, { account: SUMMARY }))

    const result = await signInAccount({ alias: 'lucky-star', password: 'synthetic-pass' })
    const { path, init, headers } = sentRequest()

    expect(result).toEqual({ ok: true, data: { account: SUMMARY } })
    expect(path).toBe('/api/account/sign-in')
    expect(init.method).toBe('POST')
    expect(headers.get('X-IGames-Request')).toBe('1')
    expect(headers.get('Content-Type')).toBe('application/json')
    expect(init.body).toBe('{"alias":"lucky-star","password":"synthetic-pass"}')
  })

  it.each([
    [
      'save',
      () => saveFavouriteGame('10-001-nights'),
      'PUT',
      '/api/account/favourites/10-001-nights',
    ],
    ['remove', () => removeFavouriteGame('a b'), 'DELETE', '/api/account/favourites/a%20b'],
    [
      'read mark',
      () => markNotificationRead('new-games'),
      'PUT',
      '/api/account/notifications/new-games/read',
    ],
    ['sign-out', () => signOutAccount(), 'POST', '/api/account/sign-out'],
    ['delete', () => deleteAccount({ password: 'synthetic-pass' }), 'POST', '/api/account/delete'],
  ])(
    'sends %s to its address and gives undefined data for 204',
    async (_case, send, method, path) => {
      fetchMock.mockResolvedValue(answer(204))

      expect(await send()).toEqual({ ok: true, data: undefined })
      expect(sentRequest().path).toBe(path)
      expect(sentRequest().init.method).toBe(method)
      expect(sentRequest().headers.get('X-IGames-Request')).toBe('1')
    },
  )

  it('passes the abort signal on', async () => {
    fetchMock.mockResolvedValue(answer(200, { gameIds: [] }))
    const controller = new AbortController()

    await listFavouriteGameIds({ signal: controller.signal })

    expect(sentRequest().init.signal).toBe(controller.signal)
  })
})

describe('results', () => {
  it('gives a refusal of the server as a typed error and never throws', async () => {
    fetchMock.mockResolvedValue(
      answer(401, {
        error: {
          code: 'invalid_credentials',
          message: 'The alias or the password is not correct.',
        },
      }),
    )

    expect(await signInAccount({ alias: 'a-b-c', password: 'synthetic-pass' })).toEqual({
      ok: false,
      error: {
        code: 'invalid_credentials',
        message: 'The alias or the password is not correct.',
        status: 401,
      },
    })
  })

  it('gives the seconds of Retry-After with a refusal, and leaves out an unusable header', async () => {
    const limited = (retryAfter: string) =>
      new Response(JSON.stringify({ error: { code: 'rate_limited', message: 'Wait.' } }), {
        status: 429,
        headers: { 'Content-Type': 'application/json', 'Retry-After': retryAfter },
      })
    fetchMock.mockResolvedValueOnce(limited('540')).mockResolvedValueOnce(limited('soon'))
    const credentials = { alias: 'a-b-c', password: 'synthetic-pass' }

    expect(await signInAccount(credentials)).toMatchObject({
      ok: false,
      error: { code: 'rate_limited', status: 429, retryAfterSeconds: 540 },
    })
    const unusable = await signInAccount(credentials)
    expect(unusable.ok ? null : unusable.error).not.toHaveProperty('retryAfterSeconds')
  })

  it('gives network_error when no answer arrives', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    expect(await readAccountSession()).toMatchObject({
      ok: false,
      error: { code: 'network_error', status: 0 },
    })
  })

  it.each([
    ['an unknown error code', 400, { error: { code: 'something_new', message: 'x' } }],
    ['an HTML error page', 502, undefined],
    ['a good status with a body of another form', 200, { accounts: 'maybe', account: null }],
    ['an account with a missing field', 200, { accounts: 'on', account: { alias: 'x' } }],
  ])('gives unexpected_response for %s', async (_case, status, body) => {
    fetchMock.mockResolvedValue(
      body === undefined
        ? new Response('<html>bad gateway</html>', { status })
        : answer(status, body),
    )

    expect(await readAccountSession()).toMatchObject({
      ok: false,
      error: { code: 'unexpected_response', status },
    })
  })
})

describe('hasAccountSessionHint', () => {
  it.each([
    ['igames-session-hint=1', true],
    ['lang=fi; igames-session-hint=1', true],
    ['igames-session-hint=', false],
    ['igames-session-hint=10', false],
    ['', false],
  ])('reads %p as %p', (cookieText, expected) => {
    expect(hasAccountSessionHint(cookieText)).toBe(expected)
  })
})
