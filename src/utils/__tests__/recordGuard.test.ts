import { isRecord } from '../recordGuard'

describe('isRecord', () => {
  it('accepts plain objects', () => {
    expect(isRecord({})).toBe(true)
    expect(isRecord({ code: 'invalid_request' })).toBe(true)
  })

  it('refuses null, arrays and other values', () => {
    for (const value of [null, undefined, [], ['a'], 'text', 3, true]) {
      expect(isRecord(value)).toBe(false)
    }
  })
})
