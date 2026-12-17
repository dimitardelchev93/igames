import { expect, test, type Page } from '@playwright/test'

import { gallerySection, openGallery } from '../../helpers/gallery'
import { setWindowWidth } from '../../helpers/layout'
import { ownViewportTag } from '../../helpers/tags'

const scrollLockAttribute = 'data-scroll-locked'

function filterDemo(page: Page) {
  return gallerySection(page, 'Dialog')
}

async function openFilters(page: Page) {
  await filterDemo(page)
    .getByRole('button', { name: /^Filters \(\d+\)$/ })
    .click()
  const dialog = page.getByRole('dialog', { name: 'Filters' })
  await expect(dialog).toBeVisible()
  return dialog
}

test.describe('Filter form in three presentations', { tag: [ownViewportTag] }, () => {
  test('fills the usable screen on a phone and keeps the actions in sight on a short window', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 402, height: 400 })
    await openGallery(page)
    const dialog = await openFilters(page)

    expect(await dialog.boundingBox()).toMatchObject({ x: 0, y: 0, width: 402, height: 400 })
    await expect(dialog.getByRole('button', { name: 'Show results' })).toBeInViewport({ ratio: 1 })
    await expect(dialog.getByRole('button', { name: 'Close filters' })).toBeInViewport({ ratio: 1 })
    expect(
      await dialog.evaluate((element) =>
        element.style.getPropertyValue('--dialog-visible-block-size'),
      ),
    ).toBe('400px')
  })

  test('a resize that brings the sidebar closes the dialog and focuses the same control there', async ({
    page,
  }) => {
    await setWindowWidth(page, 768)
    await openGallery(page)
    const dialog = await openFilters(page)
    expect((await dialog.boundingBox())?.x).toBe(0)
    await dialog.getByRole('checkbox', { name: 'Demo supplier 3' }).focus()
    await page.keyboard.press('Space')

    await setWindowWidth(page, 1280)

    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.locator('html')).not.toHaveAttribute(scrollLockAttribute)
    const sidebar = page.getByRole('complementary', { name: 'Filters' })
    const sameControl = sidebar.getByRole('checkbox', { name: 'Demo supplier 3' })
    await expect(sameControl).toBeFocused()
    await expect(sameControl).toBeChecked()
  })

  test('removing an active filter keeps the keyboard user in place', async ({ page }) => {
    await setWindowWidth(page, 1280)
    await openGallery(page)
    const chips = gallerySection(page, 'Chip').getByRole('list', { name: 'Active filters' })

    await chips.getByRole('button', { name: 'Remove Slots' }).focus()
    await page.keyboard.press('Enter')

    await expect(chips.getByRole('group', { name: 'Slots' })).toHaveCount(0)
    await expect(chips.getByRole('button', { name: 'Remove Demo supplier 2' })).toBeFocused()

    await gallerySection(page, 'Chip').getByRole('button', { name: 'Clear all' }).click()
    await expect(
      gallerySection(page, 'Chip').getByRole('button', { name: 'Reset the demo' }),
    ).toBeFocused()
  })
})

test.describe('Dialog placement change', () => {
  test('a placement change while open keeps the dialog open and the focus in place', async ({
    page,
  }) => {
    await openGallery(page)
    await filterDemo(page).getByRole('button', { name: 'Open the placement switch' }).click()
    const dialog = page.getByRole('dialog', { name: 'Placement switch' })
    const contentWidth = await page.evaluate(() => document.documentElement.clientWidth)

    await dialog.getByRole('radio', { name: 'Centre' }).focus()
    await page.keyboard.press('ArrowDown')

    const drawerEnd = dialog.getByRole('radio', { name: 'Drawer at the end' })
    await expect(drawerEnd).toBeChecked()
    await expect(drawerEnd).toBeFocused()
    await expect(dialog).toBeVisible()
    const box = await dialog.boundingBox()
    expect(Math.round((box?.x ?? 0) + (box?.width ?? 0))).toBe(contentWidth)

    await page.keyboard.press('ArrowDown')
    await expect(dialog.getByRole('radio', { name: 'Drawer at the start' })).toBeFocused()
    expect((await dialog.boundingBox())?.x).toBe(0)
  })
})
