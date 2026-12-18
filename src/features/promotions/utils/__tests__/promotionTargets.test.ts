import { getCatalogue } from '@/content/catalogueLoader'

import { promotionTargetAddress } from '../promotionTargets'

describe('promotion targets', () => {
  it('leads a category target to the Games page filtered by that category', async () => {
    const catalogue = await getCatalogue('en')

    expect(
      promotionTargetAddress({ kind: 'category', category: 'jackpots' }, catalogue, 'en'),
    ).toBe('/casino?category=jackpots')
  })

  it('leads a supplier target to the Games page filtered by that supplier, in the language', async () => {
    const catalogue = await getCatalogue('fi')

    expect(
      promotionTargetAddress({ kind: 'supplier', supplier: 'pragmatic-play' }, catalogue, 'fi'),
    ).toBe('/fi/casino?suppliers=pragmatic-play')
  })
})
