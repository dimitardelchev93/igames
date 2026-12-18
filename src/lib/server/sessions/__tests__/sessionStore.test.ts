/**
 * @jest-environment node
 */
import {
  insertTestAccount,
  openTestDatabase,
  type TestDatabase,
} from '../../database/__tests__/testDatabase'
import {
  deleteExpiredSessions,
  deleteSession,
  hashSessionId,
  insertSession,
  isActiveSession,
  trimAccountSessions,
} from '../sessionStore'
import { MILLISECONDS_PER_HOUR } from '@/lib/server/clock'
import { TEST_START_TIME } from '@/lib/server/__tests__/testTime'

const NOW = TEST_START_TIME
let test: TestDatabase

function sessionIdNumber(index: number): string {
  return String(index).padStart(43, 'S')
}

beforeEach(async () => {
  test = await openTestDatabase()
  insertTestAccount(test.database, { id: 'owner', alias: 'session-owner', now: NOW })
  insertTestAccount(test.database, { id: 'other', alias: 'other-owner', now: NOW })
})

afterEach(() => {
  test.close()
})

describe('session list', () => {
  const sessionId = sessionIdNumber(1)

  beforeEach(() => {
    insertSession(test.database, {
      sessionId,
      accountId: 'owner',
      now: NOW,
      expiresAt: NOW + MILLISECONDS_PER_HOUR,
    })
  })

  it('keeps the hash of a session ID, never the ID', () => {
    const stored = test.database.prepare('SELECT id_hash FROM sessions').all()

    expect(stored).toEqual([{ id_hash: hashSessionId(sessionId) }])
    expect(JSON.stringify(stored)).not.toContain(sessionId)
  })

  it('accepts the session only for its own account and only before its end time', () => {
    const check = (accountId: string, now: number) =>
      isActiveSession(test.database, { sessionId, accountId, now })

    expect(check('owner', NOW + MILLISECONDS_PER_HOUR - 1)).toBe(true)
    expect(check('other', NOW)).toBe(false)
    expect(check('owner', NOW + MILLISECONDS_PER_HOUR)).toBe(false)
  })

  it('stops the session when its row is deleted', () => {
    deleteSession(test.database, sessionId)

    expect(isActiveSession(test.database, { sessionId, accountId: 'owner', now: NOW })).toBe(false)
  })

  it('removes ended sessions only', () => {
    insertSession(test.database, {
      sessionId: sessionIdNumber(2),
      accountId: 'owner',
      now: NOW - 2 * MILLISECONDS_PER_HOUR,
      expiresAt: NOW,
    })

    expect(deleteExpiredSessions(test.database, NOW)).toBe(1)
    expect(isActiveSession(test.database, { sessionId, accountId: 'owner', now: NOW })).toBe(true)
  })
})

describe('trimAccountSessions', () => {
  it('keeps the newest sessions of one account and leaves other accounts alone', () => {
    for (let index = 0; index < 4; index += 1) {
      insertSession(test.database, {
        sessionId: sessionIdNumber(index),
        accountId: 'owner',
        now: NOW + index,
        expiresAt: NOW + MILLISECONDS_PER_HOUR,
      })
    }
    insertSession(test.database, {
      sessionId: sessionIdNumber(9),
      accountId: 'other',
      now: NOW - 1,
      expiresAt: NOW + MILLISECONDS_PER_HOUR,
    })

    trimAccountSessions(test.database, { accountId: 'owner', kept: 2 })

    const active = (index: number, accountId = 'owner') =>
      isActiveSession(test.database, { sessionId: sessionIdNumber(index), accountId, now: NOW })
    expect([0, 1, 2, 3].map((index) => active(index))).toEqual([false, false, true, true])
    expect(active(9, 'other')).toBe(true)
  })
})
