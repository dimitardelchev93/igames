import { expect, test } from '@playwright/test'

import { gallerySection, openGallery } from '../../helpers/gallery'
import { chromiumOnlyTag } from '../../helpers/tags'

test.describe('Select open list', { tag: [chromiumOnlyTag] }, () => {
  test('opens a styled list from the keyboard and chooses a row', async ({ page }) => {
    await openGallery(page)
    const select = gallerySection(page, 'Select').getByRole('combobox', {
      name: 'Sort',
      exact: true,
    })
    const isOpen = () => select.evaluate((element) => element.matches(':open'))

    expect(await select.evaluate((element) => getComputedStyle(element).appearance)).toBe(
      'base-select',
    )
    await select.focus()
    await page.keyboard.press('Enter')
    await expect.poll(isOpen).toBe(true)
    const row = select.getByRole('option', { name: 'Newest' })
    await expect(row).toBeVisible()
    expect((await row.boundingBox())?.height).toBeGreaterThanOrEqual(44)

    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')

    await expect.poll(isOpen).toBe(false)
    await expect(select).toHaveValue('Newest')
    await expect(select).toBeFocused()
  })
})

test.describe('Select list per engine', () => {
  test('Chromium styles the list; other engines keep the native dark list and keyboard', async ({
    page,
    browserName,
  }) => {
    await openGallery(page)
    const select = gallerySection(page, 'Select').getByRole('combobox', {
      name: 'Sort',
      exact: true,
    })
    const style = await select.evaluate((element) => {
      const computed = getComputedStyle(element)
      return { appearance: computed.appearance, colorScheme: computed.colorScheme }
    })

    expect(style.colorScheme).toBe('dark')
    expect(style.appearance === 'base-select').toBe(browserName === 'chromium')
    await select.focus()
    await select.selectOption('A to Z')
    await expect(select).toHaveValue('A to Z')
    await expect(select).toBeFocused()
  })
})
