import { expect, test } from '@playwright/test'

import { scrollLockAttribute } from '../../../src/components/ui/scrollLock'
import {
  galleryFiltersButtonName,
  gallerySection,
  openGallery,
  openGalleryDialog,
} from '../../helpers/gallery'
import { readClientWidth, setWindowWidth } from '../../helpers/layout'
import { chromiumClassicScrollbarOptions } from '../../helpers/scrollbars'
import { chromiumOnlyTag } from '../../helpers/tags'

/**
 * Chromium hides scrollbars in automation by default. With a classic
 * scrollbar shown, the scroll lock must keep the page width, so content
 * behind the dialog does not move sideways.
 */
test.use({ launchOptions: chromiumClassicScrollbarOptions })

test.describe('Dialog scroll lock with a visible scrollbar', { tag: [chromiumOnlyTag] }, () => {
  test('keeps the page content in place and the drawer at the scrollbar edge', async ({ page }) => {
    await openGallery(page)
    const heading = page.getByRole('heading', { level: 1, name: 'Component gallery' })
    const contentWidth = await readClientWidth(page)
    const headingLeft = (await heading.boundingBox())?.x
    expect(contentWidth).toBeLessThan(page.viewportSize()?.width ?? 0)

    await gallerySection(page, 'Dialog').getByRole('button', { name: 'Open menu' }).click()
    const menu = page.getByRole('dialog', { name: 'Menu' })
    await expect(menu).toBeVisible()

    expect((await heading.boundingBox())?.x).toBe(headingLeft)
    const menuBox = await menu.boundingBox()
    expect(Math.round((menuBox?.x ?? 0) + (menuBox?.width ?? 0))).toBe(contentWidth)
  })

  test('a close from the caller at a resize ends the lock and keeps the page in place', async ({
    page,
  }) => {
    await setWindowWidth(page, 1280)
    await openGallery(page)
    const heading = page.getByRole('heading', { level: 1, name: 'Component gallery' })
    const atWide = {
      width: await readClientWidth(page),
      left: (await heading.boundingBox())?.x,
    }
    await setWindowWidth(page, 768)
    await openGalleryDialog(page, galleryFiltersButtonName, 'Filters')

    await setWindowWidth(page, 1280)

    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.locator('html')).not.toHaveAttribute(scrollLockAttribute)
    expect(await readClientWidth(page)).toBe(atWide.width)
    expect((await heading.boundingBox())?.x).toBe(atWide.left)
  })
})
