import { joinClassNames } from '../classNames'

describe('joinClassNames', () => {
  it('keeps the order of the parts', () => {
    expect(joinClassNames('button', 'primary', 'wide')).toBe('button primary wide')
    expect(joinClassNames('wide', 'button')).toBe('wide button')
  })

  it.each([
    ['an empty string', ''],
    ['false', false],
    ['null', null],
    ['undefined', undefined],
  ] as const)('leaves out %s without an extra space', (_, empty) => {
    expect(joinClassNames(empty, 'button', empty, 'primary', empty)).toBe('button primary')
  })

  it('gives an empty string for no class', () => {
    expect(joinClassNames()).toBe('')
    expect(joinClassNames(false, null, undefined, '')).toBe('')
  })
})
