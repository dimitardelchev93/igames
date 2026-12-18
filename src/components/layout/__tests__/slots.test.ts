import { catalogueSlotNames, pageRegionNames } from '@/config/layoutSlots'

import { hasSlotContent, slotAttribute } from '../slots'

describe('hasSlotContent', () => {
  it.each([undefined, null, false, true, ''])('treats %p as an empty slot', (content) => {
    expect(hasSlotContent(content)).toBe(false)
  })

  it.each([0, 'Text', ['item']])('treats %p as content', (content) => {
    expect(hasSlotContent(content)).toBe(true)
  })
})

describe('slotAttribute', () => {
  it.each([...pageRegionNames, ...catalogueSlotNames])('names the %s slot', (name) => {
    expect(slotAttribute(name)).toEqual({ 'data-layout-slot': name })
  })
})
