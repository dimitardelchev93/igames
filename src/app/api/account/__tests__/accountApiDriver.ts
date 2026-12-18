import { hashPassword } from '@/lib/server/passwords/passwordHash'
import { resetAccountRuntimeForTests } from '@/lib/server/runtime/accountRuntime'

import * as deleteRoute from '../delete/route'
import * as favouriteRoute from '../favourites/[gameId]/route'
import * as favouritesRoute from '../favourites/route'
import * as registerRoute from '../register/route'
import * as sessionRoute from '../session/route'
import * as signInRoute from '../sign-in/route'
import {
  NO_PARAMS,
  TEST_SECRET,
  accountsOnEnvironment,
  apiRequest,
  cookieHeaderFrom,
  createDataDirectory,
  createTestClock,
  removeDataDirectory,
  routeContext,
  startTestAccounts,
} from './accountApiHarness'

/**
 * Drives the account routes for one test file: `start` runs accounts with a
 * temporary folder, a test secret, a fixed clock, a test game list and a
 * seeded demo account, and `stop` removes them. It keeps each answer, each
 * log line and each password it sent, so a file can check that no answer and
 * no log holds a secret.
 */
export const KNOWN_GAMES = ['sweet-bonanza-1000', 'kings-jackpots']
export const DEMO_ALIAS = 'demo-tester'
export const DEMO_PASSWORD = 'synthetic-demo-password'

let lastAddress = 1

/** A new documentation address (RFC 5737) for each caller, so tests do not share rate limits. */
export function freshAddress(): string {
  lastAddress += 1
  return `198.51.100.${lastAddress}`
}

export function createAccountApiDriver() {
  const clock = createTestClock()
  const observedText: string[] = []
  const logLines: string[] = []
  const sentPasswords = new Set<string>([DEMO_PASSWORD])
  const state = { dataDirectory: '', demoPasswordHash: '' }

  async function start(): Promise<void> {
    for (const method of ['info', 'warn', 'error', 'log'] as const) {
      jest.spyOn(console, method).mockImplementation((...parts: unknown[]) => {
        logLines.push(parts.map(String).join(' '))
      })
    }
    state.demoPasswordHash = await hashPassword(DEMO_PASSWORD)
    state.dataDirectory = createDataDirectory()
    await startTestAccounts({
      environment: accountsOnEnvironment(state.dataDirectory, {
        IGAMES_DEMO_ACCOUNT_ALIAS: DEMO_ALIAS,
        IGAMES_DEMO_ACCOUNT_PASSWORD_HASH: state.demoPasswordHash,
      }),
      clock,
      knownGameIds: KNOWN_GAMES,
    })
  }

  async function stop(): Promise<void> {
    await resetAccountRuntimeForTests()
    removeDataDirectory(state.dataDirectory)
    jest.restoreAllMocks()
  }

  async function observe(response: Response): Promise<Response> {
    observedText.push(await response.clone().text(), ...response.headers.getSetCookie())
    return response
  }

  function readSession(cookie?: string) {
    return sessionRoute.GET(apiRequest('GET', '/api/account/session', { cookie })).then(observe)
  }

  function register(alias: string, password: string, address = freshAddress()) {
    sentPasswords.add(password)
    return registerRoute
      .POST(
        apiRequest('POST', '/api/account/register', { body: { alias, password }, address }),
        NO_PARAMS,
      )
      .then(observe)
  }

  function signIn(alias: string, password: string, address = freshAddress()) {
    sentPasswords.add(password)
    return signInRoute
      .POST(
        apiRequest('POST', '/api/account/sign-in', { body: { alias, password }, address }),
        NO_PARAMS,
      )
      .then(observe)
  }

  async function registeredCookie(
    alias: string,
    password = `${alias}-synthetic-pass`,
  ): Promise<string> {
    const response = await register(alias, password)
    expect(response.status).toBe(201)
    return cookieHeaderFrom(response)
  }

  function listFavourites(cookie: string) {
    return favouritesRoute
      .GET(apiRequest('GET', '/api/account/favourites', { cookie }), NO_PARAMS)
      .then(observe)
  }

  function putFavourite(cookie: string, gameId: string) {
    return favouriteRoute
      .PUT(
        apiRequest('PUT', `/api/account/favourites/${gameId}`, { cookie }),
        routeContext({ gameId }),
      )
      .then(observe)
  }

  function deleteFavourite(cookie: string, gameId: string) {
    return favouriteRoute
      .DELETE(
        apiRequest('DELETE', `/api/account/favourites/${gameId}`, { cookie }),
        routeContext({ gameId }),
      )
      .then(observe)
  }

  function deleteAccount(cookie: string, password: string) {
    sentPasswords.add(password)
    return deleteRoute
      .POST(apiRequest('POST', '/api/account/delete', { cookie, body: { password } }), NO_PARAMS)
      .then(observe)
  }

  /**
   * Each secret text found in an answer or a log line: a password that the
   * file sent, the demo hash, any scrypt hash text and the secret. A log line
   * must also hold no alias of the demo account and no token.
   */
  function findSecretLeaks(): Readonly<{ answers: string[]; logs: string[] }> {
    const secretTexts = [...sentPasswords, state.demoPasswordHash, '$scrypt$', TEST_SECRET]
    const answers = observedText.join('\n')
    const logs = logLines.join('\n')
    return {
      answers: secretTexts.filter((text) => answers.includes(text)),
      logs: [...secretTexts, DEMO_ALIAS, 'igames-session=', 'eyJ'].filter((text) =>
        logs.includes(text),
      ),
    }
  }

  return {
    start,
    stop,
    clock,
    logLines,
    observedText,
    findSecretLeaks,
    observe,
    readSession,
    register,
    signIn,
    registeredCookie,
    listFavourites,
    putFavourite,
    deleteFavourite,
    deleteAccount,
  }
}
