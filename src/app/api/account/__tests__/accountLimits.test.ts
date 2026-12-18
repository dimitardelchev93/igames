/**
 * @jest-environment node
 */
import { MILLISECONDS_PER_MINUTE } from '@/lib/server/clock'

import * as deleteRoute from '../delete/route'
import * as favouriteRoute from '../favourites/[gameId]/route'
import * as favouritesRoute from '../favourites/route'
import * as notificationsRoute from '../notifications/route'
import * as registerRoute from '../register/route'
import * as rewardReadRoute from '../rewards/[itemId]/read/route'
import * as rewardsRoute from '../rewards/route'
import * as sessionRoute from '../session/route'
import * as signInRoute from '../sign-in/route'
import * as signOutRoute from '../sign-out/route'
import { readJson } from './accountApiHarness'
import { freshAddress, createAccountApiDriver } from './accountApiDriver'

/**
 * The rate limits, the hash queue and the methods of each route.
 */
const TEN_MINUTES_MS = 10 * MILLISECONDS_PER_MINUTE
const api = createAccountApiDriver()

/**
 * Each registration and each sign-in computes a password hash at the cost of
 * production. One test makes up to seven of them, and a busy machine needs
 * more than the default five seconds for that.
 */
jest.setTimeout(30_000)
const { clock, register, signIn, registeredCookie } = api

beforeAll(api.start)
afterAll(api.stop)

describe('rate limits', () => {
  it('refuses the sixth failed sign-in for one address and alias in ten minutes', async () => {
    await registeredCookie('limited-user', 'limited-user-password')
    const address = freshAddress()
    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect((await signIn('limited-user', 'wrong-password', address)).status).toBe(401)
    }

    const limited = await signIn('limited-user', 'limited-user-password', address)
    expect(limited.status).toBe(429)
    expect(Number(limited.headers.get('retry-after'))).toBeGreaterThan(0)
    expect(await readJson(limited)).toMatchObject({ error: { code: 'rate_limited' } })

    clock.advance(TEN_MINUTES_MS)
    expect((await signIn('limited-user', 'limited-user-password', address)).status).toBe(200)
  })

  it('refuses the sixth of ten parallel wrong sign-ins for one address and alias', async () => {
    await registeredCookie('parallel-user', 'parallel-user-password')
    const address = freshAddress()

    const responses = await Promise.all(
      Array.from({ length: 10 }, (_unused, index) =>
        signIn('parallel-user', `wrong-password-${index}`, address),
      ),
    )

    expect(responses.map((response) => response.status)).toEqual([
      ...Array<number>(5).fill(401),
      ...Array<number>(5).fill(429),
    ])
  })

  it('refuses the fourth registration from one address in one hour', async () => {
    const address = freshAddress()
    const statuses: number[] = []
    for (const alias of ['burst-one', 'burst-two', 'burst-three', 'burst-four']) {
      statuses.push((await register(alias, 'burst-synthetic-pass', address)).status)
    }

    expect(statuses).toEqual([201, 201, 201, 429])
  })

  it('refuses a hash over the queue limit with server_busy', async () => {
    const attempts = Array.from({ length: 11 }, (_unused, index) =>
      signIn(`queue-${index}`, 'queue-synthetic-pass', freshAddress()),
    )
    const responses = await Promise.all(attempts)
    const statuses = responses.map((response) => response.status).sort()

    expect(statuses).toEqual([...Array<number>(10).fill(401), 503])
    const busy = responses.find((response) => response.status === 503)
    expect(busy?.headers.get('retry-after')).toBe('2')
  })
})

describe('the methods of each route', () => {
  it('offers no GET on an address that changes state', () => {
    for (const route of [
      registerRoute,
      signInRoute,
      signOutRoute,
      deleteRoute,
      favouriteRoute,
      rewardReadRoute,
    ]) {
      expect(route).not.toHaveProperty('GET')
    }
    expect(Object.keys(sessionRoute).filter((name) => /^[A-Z]+$/.test(name))).toEqual(['GET'])
  })

  it('makes each route dynamic in the Node runtime', () => {
    for (const route of [
      sessionRoute,
      registerRoute,
      favouritesRoute,
      rewardsRoute,
      notificationsRoute,
    ]) {
      expect(route.dynamic).toBe('force-dynamic')
      expect(route.runtime).toBe('nodejs')
    }
  })
})

describe('secrets in answers and logs', () => {
  it('puts no password, hash, secret or token in an answer or a log line', () => {
    expect(api.observedText.length).toBeGreaterThan(0)
    expect(api.logLines).toContain('[accounts] accounts on')
    expect(api.findSecretLeaks()).toEqual({ answers: [], logs: [] })
  })
})
