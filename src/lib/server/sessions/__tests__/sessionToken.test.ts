/**
 * @jest-environment node
 */
import { SignJWT, UnsecuredJWT } from 'jose'

import { createSessionTokenCodec } from '../sessionToken'
import { MILLISECONDS_PER_HOUR } from '@/lib/server/clock'
import { TEST_START_TIME } from '@/lib/server/__tests__/testTime'

const SECRET = new Uint8Array(Buffer.from('test-only-secret-never-used-in-production'))
const OTHER_SECRET = new Uint8Array(Buffer.from('another-test-only-secret-for-this-test!!'))
const NOW = TEST_START_TIME
const SESSION_ID = 'A'.repeat(43)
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
): Promise<string> {
  const jwt = new SignJWT({ sid: SESSION_ID })
    .setProtectedHeader({ alg: 'HS256', typ: tokenType })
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
})
