import { MILLISECONDS_PER_SECOND, toWholeSeconds } from '../clock'

describe('toWholeSeconds', () => {
  it('rounds a time down to the whole second that a JWT and a cookie keep', () => {
    expect(toWholeSeconds(0)).toBe(0)
    expect(toWholeSeconds(MILLISECONDS_PER_SECOND - 1)).toBe(0)
    expect(toWholeSeconds(2 * MILLISECONDS_PER_SECOND)).toBe(2)
    expect(toWholeSeconds(2 * MILLISECONDS_PER_SECOND + 999)).toBe(2)
  })
})
