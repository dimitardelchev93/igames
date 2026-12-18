import { hasSlotContent } from '../hasSlotContent'

describe('hasSlotContent', () => {
  it.each([undefined, null, false, true, ''])('treats %p as an empty slot', (content) => {
    expect(hasSlotContent(content)).toBe(false)
  })

  it.each([0, 'Text', ['item']])('treats %p as content', (content) => {
    expect(hasSlotContent(content)).toBe(true)
  })
})
