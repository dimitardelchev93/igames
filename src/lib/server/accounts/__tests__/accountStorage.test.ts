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
import type { SessionService } from '../../sessions/sessionService'
import { createAccountService } from '../accountService'
import {
  countRegisteredAccounts,
  findAccountByAlias,
  hasDemoAccount,
  insertAccount,
} from '../accountStore'
import { initialsFromAlias, isAlias, normalizeAlias } from '../aliasRule'
import { seedDemoAccount } from '../demoAccountSeed'
import { NEW_ACCOUNT_PROFILE } from '../displayProfiles'
import { listFavouriteGameIds } from '../favouriteStore'
import { MILLISECONDS_PER_DAY } from '@/lib/server/clock'
import { TEST_START_TIME } from '@/lib/server/__tests__/testTime'

const NOW = TEST_START_TIME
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
 * A service over the test database. Its hash queue counts each password
 * check, and the hash of the unknown alias is a cheap hand-made hash text.
 */
function createTestService(unknownAliasHash = 'placeholder-hash-for-tests') {
  const clock = () => NOW
  const limiter = createConcurrencyLimiter({ maximumRunning: 2, maximumWaiting: 8 })
  const hashChecks = { count: 0 }
  const service = createAccountService({
    database: test.database,
    clock,
    sessions: {
      issue: () => Promise.resolve({ token: 't', maxAgeSeconds: 1 }),
    } as unknown as SessionService,
    hashQueue: {
      load: limiter.load,
      run: (task) => {
        hashChecks.count += 1
        return limiter.run(task)
      },
    },
    rateLimiters: {
      signInByAddressAndAlias: createRateLimiter({ limit: 5, windowMs: 1, clock }),
      signInByAddress: createRateLimiter({ limit: 20, windowMs: 1, clock }),
      registrationByAddress: createRateLimiter({ limit: 3, windowMs: 1, clock }),
    },
    isKnownGameId: () => Promise.resolve(false),
    createAccountId: newId,
    unknownAliasHash,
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
    const cheapHash = (password: string) => {
      const salt = Buffer.from('fedcba9876543210')
      const key = scryptSync(password, salt, 32, { N: 1024, r: 8, p: 1 })
      const encode = (bytes: Buffer) => bytes.toString('base64').replace(/=+$/, '')
      return `$scrypt$ln=10,r=8,p=1$${encode(salt)}$${encode(key)}`
    }
    insertAccount(test.database, {
      id: newId(),
      alias: 'known-alias',
      passwordHash: cheapHash('the-real-password'),
      isDemo: false,
      initials: 'KA',
      profile: NEW_ACCOUNT_PROFILE,
      now: NOW,
    })
    const { service, hashChecks } = createTestService(cheapHash('a-random-password'))
    const attempt = (alias: string) =>
      service.signIn({ alias, password: 'a-guess-1234', clientAddress: '203.0.113.2' })

    expect(await attempt('known-alias')).toEqual({ kind: 'invalid_credentials' })
    expect(hashChecks.count).toBe(1)
    expect(await attempt('unknown-alias')).toEqual({ kind: 'invalid_credentials' })
    expect(hashChecks.count).toBe(2)
    expect(await attempt('a-random-password')).toEqual({ kind: 'invalid_credentials' })
  })
})
