import { fixtureCatalogue } from '@/features/games/fixtures/catalogueFixtures'

import { isCategoryId, isGameId, isIdForm, isSortOrder, isSupplierId } from '../catalogueIds'

describe('the catalogue IDs', () => {
  it.each(['sweet-bonanza-1000', '10-001-nights', 'all', '3-oaks-gaming'])(
    'accepts the slug %s',
    (value) => {
      expect(isIdForm(value)).toBe(true)
    },
  )

  it.each([
    '',
    'Sweet-Bonanza',
    'sweet bonanza',
    '-sweet',
    'sweet-',
    'sweet--bonanza',
    "king's",
    7,
    null,
  ])('refuses %p as an ID', (value) => {
    expect(isIdForm(value)).toBe(false)
  })

  it('knows an ID only when the catalogue holds it', () => {
    expect(isGameId(fixtureCatalogue, 'kings-luck-2')).toBe(true)
    expect(isGameId(fixtureCatalogue, 'kings-luck-3')).toBe(false)
    expect(isSupplierId(fixtureCatalogue, 'gamma-works')).toBe(true)
    expect(isSupplierId(fixtureCatalogue, 'zeta')).toBe(false)
    expect(isCategoryId(fixtureCatalogue, 'table')).toBe(true)
    expect(isCategoryId(fixtureCatalogue, 'alpha-games')).toBe(false)
  })

  it('knows the four sort orders', () => {
    expect(['recommended', 'a-z', 'z-a', 'newest'].every(isSortOrder)).toBe(true)
    expect(isSortOrder('price')).toBe(false)
    expect(isSortOrder(undefined)).toBe(false)
  })
})
