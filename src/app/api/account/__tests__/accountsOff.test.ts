/**
 * @jest-environment node
 */
import { chmodSync, existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

import { resetAccountRuntimeForTests } from '@/lib/server/runtime/accountRuntime'

import * as healthRoute from '../../health/route'
import * as deleteRoute from '../delete/route'
import * as favouriteRoute from '../favourites/[gameId]/route'
import * as favouritesRoute from '../favourites/route'
import * as notificationReadRoute from '../notifications/[itemId]/read/route'
import * as notificationsRoute from '../notifications/route'
import * as registerRoute from '../register/route'
import * as rewardReadRoute from '../rewards/[itemId]/read/route'
import * as rewardsRoute from '../rewards/route'
import * as sessionRoute from '../session/route'
import * as signInRoute from '../sign-in/route'
import * as signOutRoute from '../sign-out/route'
import {
  NO_PARAMS,
  TEST_SECRET,
  accountsOnEnvironment,
  apiRequest,
  createDataDirectory,
  readJson,
  removeDataDirectory,
  routeContext,
  startTestAccounts,
} from './accountApiHarness'

/**
 * Counts each load of the module that loads `node:sqlite`. Accounts that are
 * off, or that stop at a bad data folder, must never load it.
 */
const mockDatabaseModuleLoads = { count: 0 }
jest.mock('@/lib/server/runtime/startAccountsOn', () => {
  mockDatabaseModuleLoads.count += 1
  return jest.requireActual<object>('@/lib/server/runtime/startAccountsOn')
})

const logLines: string[] = []
let dataDirectory: string

beforeEach(() => {
  logLines.length = 0
  dataDirectory = createDataDirectory()
  for (const method of ['info', 'warn', 'error', 'log'] as const) {
    jest.spyOn(console, method).mockImplementation((...parts: unknown[]) => {
      logLines.push(parts.map(String).join(' '))
    })
  }
})

afterEach(async () => {
  await resetAccountRuntimeForTests()
  chmodSync(dataDirectory, 0o700)
  removeDataDirectory(dataDirectory)
  jest.restoreAllMocks()
})

const cookie = 'igames-session=any.token.value'
const credentials = { alias: 'off-user', password: 'synthetic-pass' }

/** Each request of the API except the session read, as the page would send it. */
function everyOtherRequest(): Array<[string, () => Promise<Response>]> {
  const game = routeContext({ gameId: 'kings-jackpots' })
  const item = routeContext({ itemId: 'new-games' })
  return [
    [
      'register',
      () => registerRoute.POST(apiRequest('POST', '/x', { body: credentials }), NO_PARAMS),
    ],
    ['sign-in', () => signInRoute.POST(apiRequest('POST', '/x', { body: credentials }), NO_PARAMS)],
    ['sign-out', () => signOutRoute.POST(apiRequest('POST', '/x', { cookie }), NO_PARAMS)],
    [
      'delete',
      () =>
        deleteRoute.POST(apiRequest('POST', '/x', { cookie, body: { password: 'x' } }), NO_PARAMS),
    ],
    ['favourites', () => favouritesRoute.GET(apiRequest('GET', '/x', { cookie }), NO_PARAMS)],
    ['save', () => favouriteRoute.PUT(apiRequest('PUT', '/x', { cookie }), game)],
    ['remove', () => favouriteRoute.DELETE(apiRequest('DELETE', '/x', { cookie }), game)],
    ['rewards', () => rewardsRoute.GET(apiRequest('GET', '/x', { cookie }), NO_PARAMS)],
    ['notifications', () => notificationsRoute.GET(apiRequest('GET', '/x', { cookie }), NO_PARAMS)],
    ['reward read', () => rewardReadRoute.PUT(apiRequest('PUT', '/x', { cookie }), item)],
    [
      'notification read',
      () => notificationReadRoute.PUT(apiRequest('PUT', '/x', { cookie }), item),
    ],
  ]
}

async function expectAccountsOff(): Promise<void> {
  const session = await sessionRoute.GET(apiRequest('GET', '/api/account/session', { cookie }))
  expect(session.status).toBe(200)
  expect(await readJson(session)).toEqual({ accounts: 'off', account: null })

  for (const [name, send] of everyOtherRequest()) {
    const response = await send()
    expect({ name, status: response.status }).toEqual({ name, status: 503 })
    expect(await readJson(response)).toMatchObject({ error: { code: 'accounts_off' } })
  }

  const health = healthRoute.GET()
  expect(await readJson(health)).toEqual({ status: 'ok' })
  expect(readdirSync(dataDirectory)).toEqual([])
}

describe('accounts off', () => {
  it.each([
    ['no setting', {}],
    ['IGAMES_ACCOUNTS=off', { IGAMES_ACCOUNTS: 'off' }],
  ])(
    'refuses each account request with %s, writes no file and logs nothing',
    async (_case, environment) => {
      await startTestAccounts({
        environment: { ...environment, AUTH_SECRET: TEST_SECRET, IGAMES_DATA_DIR: dataDirectory },
      })

      await expectAccountsOff()
      expect(logLines).toEqual([])
      expect(mockDatabaseModuleLoads.count).toBe(0)
    },
  )
})

describe('fail closed', () => {
  function withSetting(name: string, value: string | undefined) {
    return { ...accountsOnEnvironment(dataDirectory), [name]: value }
  }

  it.each([
    ['a switch value other than on or off', 'IGAMES_ACCOUNTS', 'yes', 'invalid_switch'],
    ['no secret', 'AUTH_SECRET', undefined, 'secret_missing'],
    ['a short secret', 'AUTH_SECRET', Buffer.alloc(31, 1).toString('base64'), 'secret_too_short'],
    ['a secret that is not base64', 'AUTH_SECRET', 'not base64 at all!', 'secret_not_base64'],
    ['no data folder', 'IGAMES_DATA_DIR', undefined, 'data_dir_missing'],
    ['a relative data folder', 'IGAMES_DATA_DIR', 'data', 'data_dir_not_absolute'],
    ['no public origin', 'IGAMES_PUBLIC_ORIGIN', undefined, 'origin_missing'],
    [
      'an origin with a path',
      'IGAMES_PUBLIC_ORIGIN',
      'https://igames.example/app',
      'origin_invalid',
    ],
    [
      'a public http origin',
      'IGAMES_PUBLIC_ORIGIN',
      'http://igames.example',
      'origin_insecure_http',
    ],
  ])(
    'stays off with %s and logs one line with the reason only',
    async (_case, name, value, reason) => {
      await startTestAccounts({ environment: withSetting(name, value) })

      await expectAccountsOff()
      expect(logLines).toEqual([`[accounts] accounts off: ${reason}`])
      expect(logLines.join('\n')).not.toContain(TEST_SECRET)
      expect(mockDatabaseModuleLoads.count).toBe(0)
    },
  )

  it('stays off when the data folder does not exist', async () => {
    const missing = join(dataDirectory, 'missing')
    await startTestAccounts({ environment: accountsOnEnvironment(missing) })

    await expectAccountsOff()
    expect(existsSync(missing)).toBe(false)
    expect(logLines).toEqual(['[accounts] accounts off: data_dir_not_found'])
    expect(mockDatabaseModuleLoads.count).toBe(0)
  })

  it('stays off when the data folder cannot be written', async () => {
    chmodSync(dataDirectory, 0o500)
    await startTestAccounts({ environment: accountsOnEnvironment(dataDirectory) })

    await expectAccountsOff()
    expect(logLines).toEqual(['[accounts] accounts off: data_dir_not_writable'])
    expect(readdirSync(dataDirectory)).toEqual([])
    expect(mockDatabaseModuleLoads.count).toBe(0)
  })
})

describe('the cookie rule of the origin', () => {
  async function registerWithOrigin(origin: string): Promise<Response> {
    await startTestAccounts({
      environment: accountsOnEnvironment(dataDirectory, { IGAMES_PUBLIC_ORIGIN: origin }),
    })
    return registerRoute.POST(
      apiRequest('POST', '/api/account/register', {
        body: { alias: 'cookie-check', password: 'synthetic-pass' },
        headers: { Origin: origin },
      }),
      NO_PARAMS,
    )
  }

  it('uses the __Host- name and Secure on an https origin', async () => {
    const response = await registerWithOrigin('https://igames.example')
    const [sessionCookie, hintCookie] = response.headers.getSetCookie()

    expect(response.status).toBe(201)
    expect(sessionCookie).toMatch(
      /^__Host-igames-session=[^;]+; Path=\/; Max-Age=604800; HttpOnly; Secure; SameSite=Lax$/,
    )
    expect(sessionCookie).not.toMatch(/Domain=/i)
    expect(hintCookie).toBe('igames-session-hint=1; Path=/; Max-Age=604800; Secure; SameSite=Lax')
  })

  it.each(['http://localhost:3382', 'http://127.0.0.1:3382'])(
    'uses a plain name with no Secure on the loopback origin %s',
    async (origin) => {
      const response = await registerWithOrigin(origin)
      const [sessionCookie] = response.headers.getSetCookie()

      expect(response.status).toBe(201)
      expect(sessionCookie).toMatch(
        /^igames-session=[^;]+; Path=\/; Max-Age=604800; HttpOnly; SameSite=Lax$/,
      )
    },
  )
})
