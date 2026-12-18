import 'server-only'

import type { DatabaseSync } from 'node:sqlite'

import { findAccountById, type AccountRecord } from '../accounts/accountStore'
import { MILLISECONDS_PER_SECOND, type Clock } from '../clock'
import { runInTransaction } from '../database/transaction'
import { ACCOUNT_LIMITS } from '../limits/accountLimits'
import type { SessionTokenCodec } from './sessionToken'
import { deleteSession, insertSession, isActiveSession, trimAccountSessions } from './sessionStore'

/**
 * Issues, checks and ends sessions. A session is valid only when the token
 * signature, its type and its end time pass, and the server-side list still
 * holds it for the same account. Each sign-in gets a fresh session ID.
 */
export type IssuedSession = Readonly<{
  token: string
  maxAgeSeconds: number
}>

export type AuthenticatedSession = Readonly<{
  account: AccountRecord
  sessionId: string
}>

export type SessionService = Readonly<{
  issue: (accountId: string) => Promise<IssuedSession>
  authenticate: (token: string | null) => Promise<AuthenticatedSession | null>
  end: (token: string | null) => Promise<void>
}>

export function createSessionService(dependencies: {
  database: DatabaseSync
  clock: Clock
  tokens: SessionTokenCodec
  createSessionId: () => string
}): SessionService {
  const { database, clock, tokens, createSessionId } = dependencies

  /**
   * The end time is a whole second, because a JWT keeps seconds. The token,
   * the list row and the cookie Max-Age then end at the same moment.
   */
  async function issue(accountId: string): Promise<IssuedSession> {
    const now = clock()
    const expiresAt =
      Math.floor((now + ACCOUNT_LIMITS.sessionLifetimeMs) / MILLISECONDS_PER_SECOND) *
      MILLISECONDS_PER_SECOND
    const sessionId = createSessionId()
    runInTransaction(database, () => {
      insertSession(database, { sessionId, accountId, now, expiresAt })
      trimAccountSessions(database, { accountId, kept: ACCOUNT_LIMITS.maximumSessionsPerAccount })
    })
    const token = await tokens.issue({ accountId, sessionId, issuedAt: now, expiresAt })
    return { token, maxAgeSeconds: Math.floor((expiresAt - now) / MILLISECONDS_PER_SECOND) }
  }

  async function authenticate(token: string | null): Promise<AuthenticatedSession | null> {
    if (token === null) {
      return null
    }
    const now = clock()
    const claims = await tokens.verify(token, now)
    if (!claims || !isActiveSession(database, { ...claims, now })) {
      return null
    }
    const account = findAccountById(database, claims.accountId)
    return account ? { account, sessionId: claims.sessionId } : null
  }

  /** Ends the session of a valid token. An invalid token has no session to end. */
  async function end(token: string | null): Promise<void> {
    const session = await authenticate(token)
    if (session) {
      deleteSession(database, session.sessionId)
    }
  }

  return { issue, authenticate, end }
}
