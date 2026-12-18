/**
 * @jest-environment node
 */
import { MILLISECONDS_PER_DAY } from '@/lib/server/clock'

import * as registerRoute from '../register/route'
import * as rewardReadRoute from '../rewards/[itemId]/read/route'
import * as rewardsRoute from '../rewards/route'
import * as signOutRoute from '../sign-out/route'
import {
  NO_PARAMS,
  apiRequest,
  cookieHeaderFrom,
  readJson,
  routeContext,
} from './accountApiHarness'
import { DEMO_ALIAS, DEMO_PASSWORD, freshAddress, createAccountApiDriver } from './accountApiDriver'

/**
 * The session read, registration, sign-in, sign-out, the end time of a
 * session and account deletion.
 */
const SEVEN_DAYS_MS = 7 * MILLISECONDS_PER_DAY
const api = createAccountApiDriver()
const {
  clock,
  readSession,
  register,
  signIn,
  registeredCookie,
  listFavourites,
  putFavourite,
  deleteAccount,
} = api

beforeAll(api.start)
afterAll(api.stop)

describe('session read', () => {
  it('gives the guest state with private cache headers and no cookie', async () => {
    const response = await readSession()

    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(response.headers.get('content-type')).toContain('application/json')
    expect(response.headers.getSetCookie()).toEqual([])
    expect(await readJson(response)).toEqual({ accounts: 'on', account: null })
  })

  it('gives the guest state for a forged token and removes the cookie', async () => {
    const response = await readSession('igames-session=forged.token.value; igames-session-hint=1')

    expect(await readJson(response)).toEqual({ accounts: 'on', account: null })
    expect(response.headers.getSetCookie()).toEqual([
      'igames-session=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax',
      'igames-session-hint=; Path=/; Max-Age=0; SameSite=Lax',
    ])
  })
})

describe('registration', () => {
  it('makes an account at Level 0 with the initials of its alias and sets the two cookies', async () => {
    const response = await register('Lucky-Star', 'a-synthetic-password')

    expect(response.status).toBe(201)
    expect(await readJson(response)).toEqual({
      account: {
        alias: 'lucky-star',
        initials: 'LS',
        level: 0,
        progressPercent: 0,
        nextRewardFreeSpins: null,
        unreadRewards: 0,
        unreadNotifications: 0,
      },
    })
    const [sessionCookie, hintCookie] = response.headers.getSetCookie()
    expect(sessionCookie).toMatch(
      /^igames-session=[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+; Path=\/; Max-Age=604800; HttpOnly; SameSite=Lax$/,
    )
    expect(hintCookie).toBe('igames-session-hint=1; Path=/; Max-Age=604800; SameSite=Lax')
  })

  it('refuses an alias that is taken, in any letter case', async () => {
    await registeredCookie('taken-alias')
    const response = await register('TAKEN-alias', 'another-synthetic-pass')

    expect(response.status).toBe(409)
    expect(await readJson(response)).toEqual({
      error: { code: 'alias_taken', message: 'The alias is taken.' },
    })
  })

  it.each([
    ['an email address', { alias: 'someone@example.com', password: 'synthetic-pass' }],
    ['a short alias', { alias: 'ab', password: 'synthetic-pass' }],
    ['a long alias', { alias: 'a'.repeat(21), password: 'synthetic-pass' }],
    ['a space in the alias', { alias: 'two words', password: 'synthetic-pass' }],
    ['a short password', { alias: 'valid-alias', password: 'short' }],
    ['a long password', { alias: 'valid-alias', password: 'p'.repeat(129) }],
    ['a number for the password', { alias: 'valid-alias', password: 12345678 }],
    ['an extra field', { alias: 'valid-alias', password: 'synthetic-pass', level: 7 }],
    ['a missing field', { alias: 'valid-alias' }],
  ])('refuses %s with invalid_request', async (_case, body) => {
    const response = await registerRoute.POST(
      apiRequest('POST', '/api/account/register', { body, address: freshAddress() }),
      NO_PARAMS,
    )

    expect(response.status).toBe(400)
    expect(await readJson(response)).toMatchObject({ error: { code: 'invalid_request' } })
  })

  it('counts the password length in code points after NFKC', async () => {
    const eightEmoji = '😀'.repeat(8)
    const response = await register('emoji-user', eightEmoji)

    expect(response.status).toBe(201)
  })

  it('refuses a body that is not JSON, too large or not parseable', async () => {
    const notJson = await registerRoute.POST(
      apiRequest('POST', '/api/account/register', {
        rawBody: 'alias=x&password=y',
        contentType: 'application/x-www-form-urlencoded',
      }),
      NO_PARAMS,
    )
    const tooLarge = await registerRoute.POST(
      apiRequest('POST', '/api/account/register', {
        rawBody: JSON.stringify({ alias: 'big-body', password: 'x'.repeat(5000) }),
      }),
      NO_PARAMS,
    )
    const broken = await registerRoute.POST(
      apiRequest('POST', '/api/account/register', { rawBody: '{"alias":' }),
      NO_PARAMS,
    )

    expect([notJson.status, tooLarge.status, broken.status]).toEqual([415, 413, 400])
  })
})

describe('sign-in', () => {
  beforeAll(async () => {
    await registeredCookie('sign-in-user', 'the-right-password')
  })

  it('gives the same generic refusal for a wrong password and an unknown alias', async () => {
    const wrongPassword = await signIn('sign-in-user', 'the-wrong-password')
    const unknownAlias = await signIn('nobody-here', 'the-wrong-password')

    expect(wrongPassword.status).toBe(401)
    expect(unknownAlias.status).toBe(401)
    expect(await readJson(wrongPassword)).toEqual(await readJson(unknownAlias))
  })

  it('gives a fresh session at each sign-in', async () => {
    const first = cookieHeaderFrom(await signIn('sign-in-user', 'the-right-password'))
    const second = cookieHeaderFrom(await signIn('Sign-In-User', 'the-right-password'))

    expect(first).toMatch(/^igames-session=/)
    expect(second).not.toBe(first)
    expect(await readJson(await readSession(first))).toMatchObject({
      account: { alias: 'sign-in-user' },
    })
    expect(await readJson(await readSession(second))).toMatchObject({
      account: { alias: 'sign-in-user' },
    })
  })
})

describe('the end of a session', () => {
  it('stops a token at sign-out, before its end time', async () => {
    const cookie = await registeredCookie('signing-out')
    const response = await signOutRoute.POST(
      apiRequest('POST', '/api/account/sign-out', { cookie }),
      NO_PARAMS,
    )

    expect(response.status).toBe(204)
    expect(response.headers.getSetCookie()).toEqual([
      'igames-session=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax',
      'igames-session-hint=; Path=/; Max-Age=0; SameSite=Lax',
    ])
    expect((await listFavourites(cookie)).status).toBe(401)
    expect(await readJson(await readSession(cookie))).toEqual({ accounts: 'on', account: null })
  })

  it('refuses a read mark with a token that sign-out stopped, and stores no mark', async () => {
    const stopped = cookieHeaderFrom(await signIn(DEMO_ALIAS, DEMO_PASSWORD))
    const current = cookieHeaderFrom(await signIn(DEMO_ALIAS, DEMO_PASSWORD))
    await signOutRoute.POST(
      apiRequest('POST', '/api/account/sign-out', { cookie: stopped }),
      NO_PARAMS,
    )

    const mark = await rewardReadRoute.PUT(
      apiRequest('PUT', '/api/account/rewards/welcome-free-spins/read', { cookie: stopped }),
      routeContext({ itemId: 'welcome-free-spins' }),
    )

    expect(mark.status).toBe(401)
    expect(await readJson(mark)).toMatchObject({ error: { code: 'unauthenticated' } })
    expect(
      await readJson(
        await rewardsRoute.GET(
          apiRequest('GET', '/api/account/rewards', { cookie: current }),
          NO_PARAMS,
        ),
      ),
    ).toMatchObject({ items: [{ id: 'welcome-free-spins', read: false }, expect.anything()] })
  })

  it('accepts a sign-out with no session', async () => {
    const response = await signOutRoute.POST(apiRequest('POST', '/api/account/sign-out'), NO_PARAMS)

    expect(response.status).toBe(204)
  })

  it('stops a token at its end time', async () => {
    const cookie = await registeredCookie('expiring-user')
    clock.advance(SEVEN_DAYS_MS)

    expect(await readJson(await readSession(cookie))).toEqual({ accounts: 'on', account: null })
    expect((await listFavourites(cookie)).status).toBe(401)
  })

  it('refuses private access to an expired token that the browser still sends, and a new sign-in works', async () => {
    const cookie = await registeredCookie('expired-returns', 'expired-returns-password')
    expect((await putFavourite(cookie, 'kings-jackpots')).status).toBe(204)
    clock.advance(SEVEN_DAYS_MS)

    expect((await putFavourite(cookie, 'sweet-bonanza-1000')).status).toBe(401)
    expect((await listFavourites(cookie)).status).toBe(401)
    const fresh = cookieHeaderFrom(await signIn('expired-returns', 'expired-returns-password'))

    expect(fresh).not.toBe(cookie)
    expect(await readJson(await listFavourites(fresh))).toEqual({ gameIds: ['kings-jackpots'] })
    expect((await listFavourites(cookie)).status).toBe(401)
  })
})

describe('account deletion', () => {
  it('asks for the password with the generic refusal', async () => {
    const cookie = await registeredCookie('keep-me', 'keep-me-password')
    const response = await deleteAccount(cookie, 'not-my-password')

    expect(response.status).toBe(401)
    expect(await readJson(response)).toMatchObject({ error: { code: 'invalid_credentials' } })
    expect(await readJson(await readSession(cookie))).toMatchObject({
      account: { alias: 'keep-me' },
    })
  })

  it('deletes the account and stops each of its tokens', async () => {
    const cookie = await registeredCookie('delete-me', 'delete-me-password')
    const otherDevice = cookieHeaderFrom(await signIn('delete-me', 'delete-me-password'))
    await putFavourite(cookie, 'kings-jackpots')

    const response = await deleteAccount(cookie, 'delete-me-password')

    expect(response.status).toBe(204)
    expect(response.headers.getSetCookie()).toHaveLength(2)
    expect((await listFavourites(cookie)).status).toBe(401)
    expect((await listFavourites(otherDevice)).status).toBe(401)
    expect((await signIn('delete-me', 'delete-me-password')).status).toBe(401)
    expect((await register('delete-me', 'a-new-synthetic-password')).status).toBe(201)
  })
})

describe('secrets in answers and logs', () => {
  it('puts no password, hash, secret or token in an answer or a log line', () => {
    expect(api.observedText.length).toBeGreaterThan(0)
    expect(api.logLines).toContain('[accounts] accounts on')
    expect(api.findSecretLeaks()).toEqual({ answers: [], logs: [] })
  })
})
