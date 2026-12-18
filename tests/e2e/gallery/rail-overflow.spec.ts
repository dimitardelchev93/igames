import { expect, test, type Locator } from '@playwright/test'

import { gallerySection, openGalleryAt } from '../../helpers/gallery'

/** The rail box around the list names the edges with overflow, and only their fades show. */
async function expectFades(rail: Locator, names: string) {
  const box = rail.locator('xpath=..')
  const fades = box.locator(':scope > span[aria-hidden="true"]')
  await expect(box).toHaveAttribute('data-overflow', names)
  await expect(fades).toHaveCount(2)
  await expect(fades.first()).toHaveCSS('opacity', names.includes('start') ? '1' : '0')
  await expect(fades.last()).toHaveCSS('opacity', names.includes('end') ? '1' : '0')
}

test.describe('Rail with overflow fades', () => {
  for (const width of [1600, 402]) {
    test(`shows no fade when all items fit, and a fade only at an edge with an item beyond it, at ${width} px`, async ({
      page,
    }) => {
      await openGalleryAt(page, { width, height: 900 })
      const section = gallerySection(page, 'Rail')
      const allFit = section.getByRole('list', { name: 'sample rail with overflow fades, all fit' })
      const overflowing = section.getByRole('list', {
        name: 'sample rail with overflow fades',
        exact: true,
      })

      await allFit.scrollIntoViewIfNeeded()
      await expect(allFit.getByRole('link')).toHaveCount(3)
      await expectFades(allFit, '')

      await overflowing.scrollIntoViewIfNeeded()
      await expectFades(overflowing, 'end')
      await overflowing.evaluate((track) => {
        track.scrollLeft = track.scrollWidth
      })
      await expectFades(overflowing, 'start')
    })
  }
})
