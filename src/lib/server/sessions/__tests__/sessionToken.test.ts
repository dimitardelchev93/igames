/**
 * @jest-environment node
 */
import { SignJWT, UnsecuredJWT } from 'jose'

import { createSessionTokenCodec } from '../sessionToken'
import { MILLISECONDS_PER_DAY, MILLISECONDS_PER_HOUR } from '@/lib/server/clock'
import { TEST_START_TIME } from '@/lib/server/__tests__/testTime'

const SECRET = new Uint8Array(Buffer.from('test-only-secret-never-used-in-production'))
const OTHER_SECRET = new Uint8Array(Buffer.from('another-test-only-secret-for-this-test!!'))
const NOW = TEST_START_TIME
const SESSION_ID = 'A'.repeat(43)
const SEVEN_DAYS_MS = 7 * MILLISECONDS_PER_DAY
const CLAIMS = {
  accountId: 'account-1',
  sessionId: SESSION_ID,
  issuedAt: NOW,
  expiresAt: NOW + MILLISECONDS_PER_HOUR,
}

function signWith(
  secret: Uint8Array,
  change: (jwt: SignJWT) => SignJWT,
  tokenType = 'igames-session+jwt',
  algorithm = 'HS256',
): Promise<string> {
  const jwt = new SignJWT({ sid: SESSION_ID })
    .setProtectedHeader({ alg: algorithm, typ: tokenType })
    .setSubject('account-1')
    .setIssuer('igames')
    .setAudience('igames')
    .setIssuedAt(NOW / 1000)
    .setExpirationTime((NOW + MILLISECONDS_PER_HOUR) / 1000)
  return change(jwt).sign(secret)
}

describe('createSessionTokenCodec', () => {
  const codec = createSessionTokenCodec(SECRET)

  it('gives back the claims of a token that it issued', async () => {
    const token = await codec.issue(CLAIMS)

    expect(await codec.verify(token, NOW + 1000)).toEqual({
      accountId: 'account-1',
      sessionId: SESSION_ID,
      expiresAt: NOW + MILLISECONDS_PER_HOUR,
    })
  })

  it('refuses a token at and after its end time', async () => {
    const token = await codec.issue(CLAIMS)

    expect(await codec.verify(token, NOW + MILLISECONDS_PER_HOUR)).toBeNull()
  })

  it('refuses a token of another secret, a changed token and an unsigned token', async () => {
    const token = await codec.issue(CLAIMS)
    const [header, payload] = token.split('.')
    const otherSecret = await signWith(OTHER_SECRET, (jwt) => jwt)
    const unsigned = new UnsecuredJWT({ sid: SESSION_ID })
      .setSubject('account-1')
      .setIssuer('igames')
      .setAudience('igames')
      .setIssuedAt(NOW / 1000)
      .setExpirationTime((NOW + MILLISECONDS_PER_HOUR) / 1000)
      .encode()

    expect(await codec.verify(otherSecret, NOW)).toBeNull()
    expect(await codec.verify(`${header}.${payload}.AAAA`, NOW)).toBeNull()
    expect(await codec.verify(unsigned, NOW)).toBeNull()
  })

  it('refuses a token of another type, issuer or audience', async () => {
    const otherType = await signWith(SECRET, (jwt) => jwt, 'JWT')
    const sameType = await signWith(SECRET, (jwt) => jwt)
    const otherIssuer = await signWith(SECRET, (jwt) => jwt.setIssuer('someone-else'))
    const otherAudience = await signWith(SECRET, (jwt) => jwt.setAudience('someone-else'))

    expect(await codec.verify(sameType, NOW)).not.toBeNull()
    expect(await codec.verify(otherType, NOW)).toBeNull()
    expect(await codec.verify(otherIssuer, NOW)).toBeNull()
    expect(await codec.verify(otherAudience, NOW)).toBeNull()
  })

  it('refuses an empty or a very long token before any check', async () => {
    expect(await codec.verify('', NOW)).toBeNull()
    expect(await codec.verify('a'.repeat(1025), NOW)).toBeNull()
  })

  it('refuses a token that lacks the account, the session, the issue time or the end time', async () => {
    const seconds = NOW / 1000
    const withClaims = (payload: Record<string, unknown>) =>
      new SignJWT(payload)
        .setProtectedHeader({ alg: 'HS256', typ: 'igames-session+jwt' })
        .setIssuer('igames')
        .setAudience('igames')
        .sign(SECRET)
    const complete = {
      sub: 'account-1',
      sid: SESSION_ID,
      iat: seconds,
      exp: seconds + 3600,
    }

    expect(await codec.verify(await withClaims(complete), NOW)).not.toBeNull()
    for (const claim of ['sub', 'sid', 'iat', 'exp'] as const) {
      const missing = Object.fromEntries(
        Object.entries(complete).filter(([name]) => name !== claim),
      )
      expect(await codec.verify(await withClaims(missing), NOW)).toBeNull()
    }
  })

  it('refuses a session ID of another form', async () => {
    for (const sessionId of ['A'.repeat(42), 'A'.repeat(44), `${'A'.repeat(42)}=`, 42]) {
      const token = await new SignJWT({ sid: sessionId })
        .setProtectedHeader({ alg: 'HS256', typ: 'igames-session+jwt' })
        .setSubject('account-1')
        .setIssuer('igames')
        .setAudience('igames')
        .setIssuedAt(NOW / 1000)
        .setExpirationTime((NOW + MILLISECONDS_PER_HOUR) / 1000)
        .sign(SECRET)
      expect(await codec.verify(token, NOW)).toBeNull()
    }
  })

  it('refuses a token signed with another HMAC algorithm and the same secret', async () => {
    for (const algorithm of ['HS384', 'HS512']) {
      expect(
        await codec.verify(await signWith(SECRET, (jwt) => jwt, undefined, algorithm), NOW),
      ).toBeNull()
    }
  })

  it('refuses a token issued more than 5 s in the future, and accepts one within 5 s', async () => {
    const atLimit = await signWith(SECRET, (jwt) => jwt.setIssuedAt((NOW + 5_000) / 1000))
    const past = await signWith(SECRET, (jwt) => jwt.setIssuedAt((NOW + 6_000) / 1000))

    expect(await codec.verify(atLimit, NOW)).not.toBeNull()
    expect(await codec.verify(past, NOW)).toBeNull()
  })

  /**
   * With the end time check ("refuses a token at and after its end time"),
   * this also refuses a token older than the session lifetime.
   */
  it('refuses a token whose life is longer than a session, so no token outlives one', async () => {
    const sessionEnd = (NOW + SEVEN_DAYS_MS) / 1000
    const fullSession = await signWith(SECRET, (jwt) => jwt.setExpirationTime(sessionEnd + 5))
    const tooLong = await signWith(SECRET, (jwt) => jwt.setExpirationTime(sessionEnd + 6))
    const thirtyDays = await signWith(SECRET, (jwt) =>
      jwt.setExpirationTime((NOW + 30 * MILLISECONDS_PER_DAY) / 1000),
    )

    expect(await codec.verify(fullSession, NOW + MILLISECONDS_PER_DAY)).not.toBeNull()
    expect(await codec.verify(tooLong, NOW + MILLISECONDS_PER_DAY)).toBeNull()
    expect(await codec.verify(thirtyDays, NOW + MILLISECONDS_PER_DAY)).toBeNull()
  })
})
