import { requirePlainHttpsAddress } from '../httpsAddress'

describe('requirePlainHttpsAddress', () => {
  it('returns an absolute https address in its normal form', () => {
    expect(requirePlainHttpsAddress('https://www.peluuri.fi/en', 'A test address')).toBe(
      'https://www.peluuri.fi/en',
    )
    expect(requirePlainHttpsAddress('https://example.com', 'A test address')).toBe(
      'https://example.com/',
    )
  })

  it('refuses another protocol, credentials and a relative address, naming the subject', () => {
    for (const address of [
      'http://example.com/',
      'javascript:alert(1)',
      'https://user:secret@example.com/',
      'https://user@example.com/',
    ]) {
      expect(() => requirePlainHttpsAddress(address, 'A test address')).toThrow(
        `A test address must be a plain https address, got "${address}".`,
      )
    }
    expect(() => requirePlainHttpsAddress('/casino', 'A test address')).toThrow()
  })
})
