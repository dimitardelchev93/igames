import { expect, test } from '@playwright/test'

import { gallerySection, openGallery } from '../../helpers/gallery'

test.describe('CarouselDots', () => {
  test('select a slide with Enter and Space and mark only that dot', async ({ page }) => {
    await openGallery(page)
    const group = gallerySection(page, 'CarouselDots')
      .getByRole('group', { name: 'Promotion slides' })
      .first()

    await group.getByRole('button', { name: 'Slide 1 of 4' }).focus()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await expect(group.getByRole('button', { name: 'Slide 2 of 4' })).toHaveAttribute(
      'aria-current',
      'true',
    )
    await page.keyboard.press('Tab')
    await page.keyboard.press('Space')

    await expect(group.getByRole('button', { name: 'Slide 3 of 4' })).toHaveAttribute(
      'aria-current',
      'true',
    )
    await expect(group.locator('[aria-current="true"]')).toHaveCount(1)
  })

  test('give each dot a 24 px target around a 12 px dot', async ({ page }) => {
    await openGallery(page)
    const dot = gallerySection(page, 'CarouselDots')
      .getByRole('button', { name: 'Slide 2 of 4' })
      .first()

    const box = await dot.boundingBox()
    const drawn = await dot.evaluate((element) => {
      const style = getComputedStyle(element, '::before')
      return { width: style.width, height: style.height }
    })

    expect(box).toMatchObject({ width: 24, height: 24 })
    expect(drawn).toEqual({ width: '12px', height: '12px' })
  })

  test('use Finnish names when the caller gives them', async ({ page }) => {
    await openGallery(page)

    await expect(
      page.getByRole('group', { name: 'Artikkelin diat' }).getByRole('button', { name: 'Dia 1/4' }),
    ).toHaveAttribute('aria-current', 'true')
  })
})
