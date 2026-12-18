/**
 * @jest-environment node
 */
import { scryptSync } from 'node:crypto'

import {
  hashPassword,
  isAcceptablePassword,
  isPasswordHashText,
  verifyPassword,
} from '../passwordHash'

const PASSWORD = 'synthetic-test-password'

/** A hash text made with scrypt directly, so the check does not use the code under test. */
function handMadeHash(password: string, cost: { ln: number; r: number; p: number }): string {
  const salt = Buffer.from('0123456789abcdef')
  const key = scryptSync(password, salt, 32, { N: 2 ** cost.ln, r: cost.r, p: cost.p })
  const encode = (bytes: Buffer) => bytes.toString('base64').replace(/=+$/, '')
  return `$scrypt$ln=${cost.ln},r=${cost.r},p=${cost.p}$${encode(salt)}$${encode(key)}`
}

describe('hashPassword', () => {
  it('gives the PHC form with the OWASP equal-cost parameters and a key that scrypt confirms', async () => {
    const hash = await hashPassword(PASSWORD)
    const match = /^\$scrypt\$ln=16,r=8,p=2\$([A-Za-z0-9+/]{22})\$([A-Za-z0-9+/]{43})$/.exec(hash)

    expect(match).not.toBeNull()
    const salt = Buffer.from(match?.[1] ?? '', 'base64')
    const expectedKey = scryptSync(PASSWORD, salt, 32, {
      N: 2 ** 16,
      r: 8,
      p: 2,
      maxmem: 80 * 1024 * 1024,
    })
    expect(match?.[2]).toBe(expectedKey.toString('base64').replace(/=+$/, ''))
  })

  it('uses a new salt each time', async () => {
    expect(await hashPassword(PASSWORD)).not.toBe(await hashPassword(PASSWORD))
  })
})

describe('verifyPassword', () => {
  const cheapHash = handMadeHash(PASSWORD, { ln: 10, r: 8, p: 1 })

  it('checks a password with the parameters of the stored hash', async () => {
    expect(await verifyPassword(PASSWORD, cheapHash)).toBe(true)
    expect(await verifyPassword('another-password', cheapHash)).toBe(false)
  })

  it('treats two keyboard forms of one password as the same password (NFKC)', async () => {
    const ligatureHash = handMadeHash('finance-pass', { ln: 10, r: 8, p: 1 })

    expect(await verifyPassword('\uFB01nance-pass', ligatureHash)).toBe(true)
  })

  it('gives false for a damaged hash text and for a cost over the limits', async () => {
    const changedKey = `${cheapHash.slice(0, -2)}AA`
    const hugeCost = handMadeHash(PASSWORD, { ln: 10, r: 8, p: 1 }).replace('ln=10', 'ln=24')

    expect(await verifyPassword(PASSWORD, changedKey)).toBe(false)
    expect(await verifyPassword(PASSWORD, 'not a hash')).toBe(false)
    expect(await verifyPassword(PASSWORD, hugeCost)).toBe(false)
    expect(isPasswordHashText(hugeCost)).toBe(false)
    expect(isPasswordHashText(cheapHash)).toBe(true)
  })
})

describe('isAcceptablePassword', () => {
  it.each([
    ['7 characters', 'x'.repeat(7), false],
    ['8 characters', 'x'.repeat(8), true],
    ['128 characters', 'x'.repeat(128), true],
    ['129 characters', 'x'.repeat(129), false],
    ['8 emoji, 16 UTF-16 units', '😀'.repeat(8), true],
    ['7 emoji, 14 UTF-16 units', '😀'.repeat(7), false],
  ])('counts code points: %s', (_case, password, expected) => {
    expect(isAcceptablePassword(password)).toBe(expected)
  })
})
