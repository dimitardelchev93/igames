import 'server-only'

import { SignJWT, jwtVerify } from 'jose'

import { MILLISECONDS_PER_SECOND, toWholeSeconds } from '../clock'
import { ACCOUNT_LIMITS } from '../limits/accountLimits'

/**
 * The session token is a JWT signed with HS256 and the server secret. It
 * names an opaque account ID and a random session ID, and nothing else of
 * the account. A valid signature is not enough: the session store must also
 * hold the session, so that sign-out and deletion stop a token at once.
 */
export const SESSION_TOKEN_TYPE = 'igames-session+jwt'
const TOKEN_ISSUER = 'igames'
const TOKEN_AUDIENCE = 'igames'
const TOKEN_ALGORITHM = 'HS256'
const MAXIMUM_TOKEN_LENGTH = 1024
const SESSION_ID_PATTERN = /^[A-Za-z0-9_-]{43}$/

/**
 * One server signs and checks the tokens on one clock, and the time claims
 * are whole seconds. Five seconds covers that rounding and a slow request.
 */
const ISSUE_TIME_TOLERANCE_SECONDS = 5
const MAXIMUM_TOKEN_LIFE_SECONDS =
  ACCOUNT_LIMITS.sessionLifetimeMs / MILLISECONDS_PER_SECOND + ISSUE_TIME_TOLERANCE_SECONDS

export type SessionClaims = Readonly<{
  accountId: string
  sessionId: string
  expiresAt: number
}>

export type SessionTokenCodec = Readonly<{
  issue: (claims: SessionClaims & { issuedAt: number }) => Promise<string>
  verify: (token: string, now: number) => Promise<SessionClaims | null>
}>

export function isSessionId(text: string): boolean {
  return SESSION_ID_PATTERN.test(text)
}

export function createSessionTokenCodec(secretKey: Uint8Array): SessionTokenCodec {
  async function issue(claims: SessionClaims & { issuedAt: number }): Promise<string> {
    return new SignJWT({ sid: claims.sessionId })
      .setProtectedHeader({ alg: TOKEN_ALGORITHM, typ: SESSION_TOKEN_TYPE })
      .setSubject(claims.accountId)
      .setIssuer(TOKEN_ISSUER)
      .setAudience(TOKEN_AUDIENCE)
      .setIssuedAt(toWholeSeconds(claims.issuedAt))
      .setExpirationTime(toWholeSeconds(claims.expiresAt))
      .sign(secretKey)
  }

  /**
   * Checks the signature with HS256 only, the token type, the issuer, the
   * audience, the end time against the given clock, an issue time that is
   * not in the future, and a life no longer than one session. Any fault
   * gives null: the caller treats the visitor as a guest.
   */
  async function verify(token: string, now: number): Promise<SessionClaims | null> {
    if (token.length === 0 || token.length > MAXIMUM_TOKEN_LENGTH) {
      return null
    }
    try {
      const { payload } = await jwtVerify(token, secretKey, {
        algorithms: [TOKEN_ALGORITHM],
        typ: SESSION_TOKEN_TYPE,
        issuer: TOKEN_ISSUER,
        audience: TOKEN_AUDIENCE,
        currentDate: new Date(now),
        clockTolerance: 0,
        requiredClaims: ['sub', 'sid', 'iat', 'exp'],
      })
      const { sub: accountId, sid: sessionId, exp, iat } = payload
      if (
        typeof accountId !== 'string' ||
        typeof sessionId !== 'string' ||
        !isSessionId(sessionId) ||
        typeof exp !== 'number' ||
        typeof iat !== 'number' ||
        iat > now / MILLISECONDS_PER_SECOND + ISSUE_TIME_TOLERANCE_SECONDS ||
        exp - iat > MAXIMUM_TOKEN_LIFE_SECONDS
      ) {
        return null
      }
      return { accountId, sessionId, expiresAt: exp * MILLISECONDS_PER_SECOND }
    } catch {
      return null
    }
  }

  return { issue, verify }
}
