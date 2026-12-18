/**
 * @jest-environment node
 */
import { scryptSync } from 'node:crypto'
import { join } from 'node:path'

import {
  insertTestAccount,
  openTestDatabase,
  type TestDatabase,
} from '../../database/__tests__/testDatabase'
import { createConcurrencyLimiter } from '../../limits/concurrencyLimiter'
import { createRateLimiter } from '../../limits/rateLimiter'
import { runAccountMaintenance } from '../../maintenance/accountMaintenance'
import { insertSession, isActiveSession } from '../../sessions/sessionStore'
import type { AuthenticatedSession, SessionService } from '../../sessions/sessionService'
import { createAccountService } from '../accountService'
import {
  countRegisteredAccounts,
  findAccountByAlias,
  hasDemoAccount,
  insertAccount,
  type AccountRecord,
} from '../accountStore'
import { initialsFromAlias, isAlias, normalizeAlias } from '../aliasRule'
import { seedDemoAccount } from '../demoAccountSeed'
import { NEW_ACCOUNT_PROFILE } from '../displayProfiles'
import { listFavouriteGameIds } from '../favouriteStore'
import { MILLISECONDS_PER_DAY } from '@/lib/server/clock'
import { TEST_START_TIME } from '@/lib/server/__tests__/testTime'

const NOW = TEST_START_TIME
const LIMIT_WINDOW_MS = 10
const DEMO = { alias: 'demo-tester', passwordHash: 'placeholder-hash-for-tests' }
let test: TestDatabase
let nextId = 0

function newId(): string {
  nextId += 1
  return `account-${nextId}`
}

beforeEach(async () => {
  test = await openTestDatabase()
})

afterEach(() => {
  test.close()
})

describe('alias rule', () => {
  it.each([
    ['lucky-star', 'LS'],
    ['lucky_star_7', 'LS'],
    ['player7', 'PL'],
    ['-x-y', 'XY'],
    ['ab_', 'AB'],
  ])('gives %s the initials %s', (alias, initials) => {
    expect(initialsFromAlias(alias)).toBe(initials)
  })

  it('accepts lower-case letters, digits, - and _ only, 3 to 20 characters', () => {
    expect(isAlias(normalizeAlias('Lucky_Star-7'))).toBe(true)
    expect(isAlias('me@example')).toBe(false)
    expect(isAlias('ab')).toBe(false)
    expect(isAlias('a'.repeat(21))).toBe(false)
    expect(isAlias('äiti')).toBe(false)
  })
})

describe('seedDemoAccount', () => {
  const knownGames = (ids: readonly string[]) => (gameId: string) =>
    Promise.resolve(ids.includes(gameId))

  it('creates the demo account one time, with only the favourites that the catalogue knows', async () => {
    const first = await seedDemoAccount({
      database: test.database,
      demoAccount: DEMO,
      now: NOW,
      isKnownGameId: knownGames(['kings-jackpots', '10-001-nights']),
      createAccountId: newId,
    })
    const second = await seedDemoAccount({
      database: test.database,
      demoAccount: { ...DEMO, alias: 'another-demo' },
      now: NOW + MILLISECONDS_PER_DAY,
      isKnownGameId: knownGames([]),
      createAccountId: newId,
    })

    const account = findAccountByAlias(test.database, DEMO.alias)
    expect([first, second]).toEqual(['created', 'present'])
    expect(account).toMatchObject({ isDemo: true, initials: 'AP', level: 7, progressPercent: 82 })
    expect(listFavouriteGameIds(test.database, account?.id ?? '')).toEqual([
      'kings-jackpots',
      '10-001-nights',
    ])
    expect(findAccountByAlias(test.database, 'another-demo')).toBeNull()
  })

  it('does not take the alias of a registered account', async () => {
    insertTestAccount(test.database, { id: newId(), alias: DEMO.alias, now: NOW })

    const outcome = await seedDemoAccount({
      database: test.database,
      demoAccount: DEMO,
      now: NOW,
      isKnownGameId: knownGames([]),
      createAccountId: newId,
    })

    expect(outcome).toBe('alias_taken')
    expect(hasDemoAccount(test.database)).toBe(false)
  })
})

describe('runAccountMaintenance', () => {
  it('deletes accounts with no sign-in for 30 days, but never the demo account, and ended sessions', async () => {
    insertTestAccount(test.database, {
      id: 'old',
      alias: 'old-account',
      now: NOW - 31 * MILLISECONDS_PER_DAY,
    })
    insertTestAccount(test.database, {
      id: 'recent',
      alias: 'recent-account',
      now: NOW - 29 * MILLISECONDS_PER_DAY,
    })
    insertTestAccount(test.database, {
      id: 'demo',
      alias: 'old-demo',
      now: NOW - 400 * MILLISECONDS_PER_DAY,
      isDemo: true,
    })
    const ended = 'E'.repeat(43)
    const active = 'F'.repeat(43)
    insertSession(test.database, {
      sessionId: ended,
      accountId: 'recent',
      now: NOW - MILLISECONDS_PER_DAY,
      expiresAt: NOW - 1,
    })
    insertSession(test.database, {
      sessionId: active,
      accountId: 'recent',
      now: NOW,
      expiresAt: NOW + MILLISECONDS_PER_DAY,
    })

    const outcome = await runAccountMaintenance({
      database: test.database,
      backupFolder: join(test.folder, 'backups'),
      now: NOW,
    })

    expect(outcome).toEqual({
      deletedAccounts: 1,
      deletedSessions: 1,
      backupName: 'igames-20261218T090000000Z-daily.sqlite',
    })
    expect(findAccountByAlias(test.database, 'old-account')).toBeNull()
    expect(hasDemoAccount(test.database)).toBe(true)
    expect(
      isActiveSession(test.database, { sessionId: active, accountId: 'recent', now: NOW }),
    ).toBe(true)
  })

  it('makes the next daily backup only when the newest is a day old', async () => {
    const backupFolder = join(test.folder, 'backups')
    await runAccountMaintenance({ database: test.database, backupFolder, now: NOW })

    const sameDay = await runAccountMaintenance({
      database: test.database,
      backupFolder,
      now: NOW + MILLISECONDS_PER_DAY - 1,
    })
    const nextDay = await runAccountMaintenance({
      database: test.database,
      backupFolder,
      now: NOW + MILLISECONDS_PER_DAY,
    })

    expect(sameDay.backupName).toBeNull()
    expect(nextDay.backupName).toBe('igames-20261219T090000000Z-daily.sqlite')
  })
})

/**
 * A cheap hash text of the real form, so a password check takes milliseconds
 * and a test can run many of them.
 */
function cheapHash(password: string): string {
  const salt = Buffer.from('fedcba9876543210')
  const key = scryptSync(password, salt, 32, { N: 1024, r: 8, p: 1 })
  const encode = (bytes: Buffer) => bytes.toString('base64').replace(/=+$/, '')
  return `$scrypt$ln=10,r=8,p=1$${encode(salt)}$${encode(key)}`
}

/**
 * A service over the test database. Its hash queue counts each password
 * check that runs, and the hash of the unknown alias is a cheap hash text.
 */
function createTestService(
  options: {
    unknownAliasHash?: string
    hashQueue?: { maximumRunning: number; maximumWaiting: number }
    clock?: { now: number }
  } = {},
) {
  const time = options.clock ?? { now: NOW }
  const clock = () => time.now
  const limiter = createConcurrencyLimiter(
    options.hashQueue ?? { maximumRunning: 2, maximumWaiting: 8 },
  )
  const hashChecks = { count: 0 }
  const service = createAccountService({
    database: test.database,
    clock,
    sessions: {
      issue: () => Promise.resolve({ token: 't', maxAgeSeconds: 1 }),
    } as unknown as SessionService,
    hashQueue: {
      load: limiter.load,
      run: (task) =>
        limiter.run(() => {
          hashChecks.count += 1
          return task()
        }),
    },
    rateLimiters: {
      signInByAddressAndAlias: createRateLimiter({ limit: 5, windowMs: LIMIT_WINDOW_MS, clock }),
      signInByAddress: createRateLimiter({ limit: 20, windowMs: LIMIT_WINDOW_MS, clock }),
      registrationByAddress: createRateLimiter({ limit: 3, windowMs: LIMIT_WINDOW_MS, clock }),
    },
    isKnownGameId: () => Promise.resolve(false),
    createAccountId: newId,
    unknownAliasHash: options.unknownAliasHash ?? 'placeholder-hash-for-tests',
  })
  return { service, hashChecks }
}

describe('registration limit', () => {
  it('closes registration at 200 registered accounts; the demo account does not count', async () => {
    for (let index = 0; index < 200; index += 1) {
      insertTestAccount(test.database, { id: newId(), alias: `filler-${index}`, now: NOW })
    }
    insertTestAccount(test.database, { id: newId(), alias: 'the-demo', now: NOW, isDemo: true })
    const { service } = createTestService()

    const outcome = await service.register({
      alias: 'one-too-many',
      password: 'synthetic-pass',
      clientAddress: '203.0.113.1',
    })

    expect(countRegisteredAccounts(test.database)).toBe(200)
    expect(outcome).toEqual({ kind: 'registration_closed' })
  })
})

describe('equal work at sign-in', () => {
  it('runs one hash of the same cost for an unknown alias as for a known one', async () => {
    insertAccount(test.database, {
      id: newId(),
      alias: 'known-alias',
      passwordHash: cheapHash('the-real-password'),
      isDemo: false,
      initials: 'KA',
      profile: NEW_ACCOUNT_PROFILE,
      now: NOW,
    })
    const { service, hashChecks } = createTestService({
      unknownAliasHash: cheapHash('a-random-password'),
    })
    const attempt = (alias: string) =>
      service.signIn({ alias, password: 'a-guess-1234', clientAddress: '203.0.113.2' })

    expect(await attempt('known-alias')).toEqual({ kind: 'invalid_credentials' })
    expect(hashChecks.count).toBe(1)
    expect(await attempt('unknown-alias')).toEqual({ kind: 'invalid_credentials' })
    expect(hashChecks.count).toBe(2)
    expect(await attempt('a-random-password')).toEqual({ kind: 'invalid_credentials' })
  })
})

describe('sign-in and deletion limits under parallel requests', () => {
  const ADDRESS = '203.0.113.9'
  const REAL_PASSWORD = 'the-real-password'
  const RATE_LIMITED = { kind: 'rate_limited', retryAfterSeconds: 1 }

  function insertKnownAccount(alias: string): AccountRecord {
    insertAccount(test.database, {
      id: newId(),
      alias,
      passwordHash: cheapHash(REAL_PASSWORD),
      isDemo: false,
      initials: 'KA',
      profile: NEW_ACCOUNT_PROFILE,
      now: NOW,
    })
    const account = findAccountByAlias(test.database, alias)
    if (!account) {
      throw new Error('The test account is not in the database.')
    }
    return account
  }

  function sessionOf(account: AccountRecord): AuthenticatedSession {
    return { account, sessionId: 'session-1' }
  }

  it('lets five parallel wrong passwords for one address and alias reach the hash, and refuses the sixth', async () => {
    insertKnownAccount('known-alias')
    const { service, hashChecks } = createTestService({
      unknownAliasHash: cheapHash('a-random-password'),
    })

    const outcomes = await Promise.all(
      Array.from({ length: 10 }, (_, index) =>
        service.signIn({
          alias: 'known-alias',
          password: `guess-${index}-x`,
          clientAddress: ADDRESS,
        }),
      ),
    )

    expect(hashChecks.count).toBe(5)
    expect(outcomes.slice(0, 5)).toEqual(Array(5).fill({ kind: 'invalid_credentials' }))
    expect(outcomes[5]).toEqual(RATE_LIMITED)
    expect(outcomes.slice(5)).toEqual(Array(5).fill(RATE_LIMITED))
  })

  it('gives an unknown alias the same answers and the same hash work under parallel tries', async () => {
    const { service, hashChecks } = createTestService({
      unknownAliasHash: cheapHash('a-random-password'),
    })

    const outcomes = await Promise.all(
      Array.from({ length: 10 }, (_, index) =>
        service.signIn({
          alias: 'unknown-alias',
          password: `guess-${index}-x`,
          clientAddress: ADDRESS,
        }),
      ),
    )

    expect(hashChecks.count).toBe(5)
    expect(outcomes.slice(0, 5)).toEqual(Array(5).fill({ kind: 'invalid_credentials' }))
    expect(outcomes.slice(5)).toEqual(Array(5).fill(RATE_LIMITED))
  })

  it('lets twenty parallel wrong passwords for one address reach the hash, over many aliases', async () => {
    const { service, hashChecks } = createTestService({
      unknownAliasHash: cheapHash('a-random-password'),
      hashQueue: { maximumRunning: 2, maximumWaiting: 100 },
    })

    const outcomes = await Promise.all(
      Array.from({ length: 30 }, (_, index) =>
        service.signIn({
          alias: `alias-${index}`,
          password: 'a-guess-1234',
          clientAddress: ADDRESS,
        }),
      ),
    )

    expect(hashChecks.count).toBe(20)
    expect(outcomes.slice(20)).toEqual(Array(10).fill(RATE_LIMITED))
  })

  it('lets five parallel wrong passwords at deletion reach the hash, and refuses the sixth', async () => {
    const account = insertKnownAccount('known-alias')
    const { service, hashChecks } = createTestService()

    const outcomes = await Promise.all(
      Array.from({ length: 10 }, (_, index) =>
        service.deleteAccount(sessionOf(account), {
          password: `guess-${index}-x`,
          clientAddress: ADDRESS,
        }),
      ),
    )

    expect(hashChecks.count).toBe(5)
    expect(outcomes.slice(0, 5)).toEqual(Array(5).fill({ kind: 'invalid_credentials' }))
    expect(outcomes.slice(5)).toEqual(Array(5).fill(RATE_LIMITED))
    expect(findAccountByAlias(test.database, 'known-alias')).not.toBeNull()
  })

  it('does not count a correct password at deletion as a failure', async () => {
    insertAccount(test.database, {
      id: newId(),
      alias: 'the-demo',
      passwordHash: cheapHash(REAL_PASSWORD),
      isDemo: true,
      initials: 'AP',
      profile: NEW_ACCOUNT_PROFILE,
      now: NOW,
    })
    const demo = findAccountByAlias(test.database, 'the-demo')
    if (!demo) {
      throw new Error('The demo account is not in the database.')
    }
    const { service } = createTestService({ unknownAliasHash: cheapHash('a-random-password') })

    for (let index = 0; index < 20; index += 1) {
      expect(
        await service.deleteAccount(sessionOf(demo), {
          password: REAL_PASSWORD,
          clientAddress: ADDRESS,
        }),
      ).toEqual({ kind: 'demo_account_protected' })
    }
    expect(
      await service.signIn({
        alias: 'other-alias',
        password: 'a-guess-1234',
        clientAddress: ADDRESS,
      }),
    ).toEqual({ kind: 'invalid_credentials' })
  })

  it('does not count a try for one alias when the limit of the address refused it', async () => {
    const clock = { now: NOW }
    const { service } = createTestService({
      unknownAliasHash: cheapHash('a-random-password'),
      hashQueue: { maximumRunning: 2, maximumWaiting: 100 },
      clock,
    })
    const attempt = (alias: string) =>
      service.signIn({ alias, password: 'a-guess-1234', clientAddress: ADDRESS })

    await Promise.all(Array.from({ length: 20 }, (_, index) => attempt(`alias-${index}`)))
    clock.now += LIMIT_WINDOW_MS / 2
    for (let index = 0; index < 5; index += 1) {
      expect(await attempt('refused-alias')).toEqual(RATE_LIMITED)
    }
    clock.now += LIMIT_WINDOW_MS / 2

    expect(await attempt('refused-alias')).toEqual({ kind: 'invalid_credentials' })
  })

  it('signs in a correct password among parallel wrong ones, and does not lock that visitor out after it', async () => {
    insertKnownAccount('known-alias')
    const { service } = createTestService({ unknownAliasHash: cheapHash('a-random-password') })
    const attempt = (password: string) =>
      service.signIn({ alias: 'known-alias', password, clientAddress: ADDRESS })

    const outcomes = await Promise.all([
      attempt('guess-1-x'),
      attempt('guess-2-x'),
      attempt('guess-3-x'),
      attempt('guess-4-x'),
      attempt(REAL_PASSWORD),
    ])

    expect(outcomes.slice(0, 4)).toEqual(Array(4).fill({ kind: 'invalid_credentials' }))
    expect(outcomes[4]).toMatchObject({ kind: 'signed_in' })
    expect(await attempt(REAL_PASSWORD)).toMatchObject({ kind: 'signed_in' })
  })

  it('counts neither a correct password nor a try that the full hash queue refused', async () => {
    insertKnownAccount('known-alias')
    const { service, hashChecks } = createTestService({
      unknownAliasHash: cheapHash('a-random-password'),
      hashQueue: { maximumRunning: 2, maximumWaiting: 0 },
    })
    const attempt = (alias: string, password: string) =>
      service.signIn({ alias, password, clientAddress: ADDRESS })

    const burst = await Promise.all(
      Array.from({ length: 4 }, (_, index) => attempt('known-alias', `guess-${index}-x`)),
    )
    expect(burst.filter((outcome) => outcome.kind === 'server_busy')).toHaveLength(2)
    expect(hashChecks.count).toBe(2)

    for (let index = 0; index < 3; index += 1) {
      expect(await attempt('other-alias', `guess-${index}-x`)).toEqual({
        kind: 'invalid_credentials',
      })
    }
    for (let index = 0; index < 20; index += 1) {
      expect(await attempt('known-alias', REAL_PASSWORD)).toMatchObject({ kind: 'signed_in' })
    }
    for (let index = 0; index < 15; index += 1) {
      expect(await attempt(`alias-${index}`, 'a-guess-1234')).toEqual({
        kind: 'invalid_credentials',
      })
    }
    expect(await attempt('last-alias', 'a-guess-1234')).toEqual(RATE_LIMITED)
  })
})
