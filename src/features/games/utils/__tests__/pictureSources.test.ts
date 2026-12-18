import { fixtureCatalogue } from '@/features/games/fixtures/catalogueFixtures'

import { getPictureSrcSet, pickPictureVariant } from '../pictureSources'

const picture = fixtureCatalogue.pictures.zeta!

describe('the picture sources', () => {
  it.each([
    [100, '/pictures/zeta-240.webp'],
    [240, '/pictures/zeta-240.webp'],
    [241, '/pictures/zeta-330.webp'],
    [640, '/pictures/zeta-330.webp'],
  ])('gives a request of %s px the file %s', (width, src) => {
    expect(pickPictureVariant(picture, width).src).toBe(src)
  })

  it('lists each variant with its width', () => {
    expect(getPictureSrcSet(picture)).toBe(
      '/pictures/zeta-240.webp 240w, /pictures/zeta-330.webp 330w',
    )
  })
})
