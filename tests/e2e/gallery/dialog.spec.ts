import { expect, test, type Page } from '@playwright/test'

import { scrollLockAttribute } from '../../../src/components/ui/scrollLock'
import {
  gallerySection,
  hasFocusInside,
  openGallery,
  openGalleryDialog,
} from '../../helpers/gallery'
import { findLayoutFaults, readClientWidth, setWindowWidth } from '../../helpers/layout'
import { ownViewportTag } from '../../helpers/tags'

function dialogExamples(page: Page) {
  return gallerySection(page, 'Dialog')
}

function openGameDetails(page: Page) {
  return openGalleryDialog(page, 'Open game details', 'Demo game')
}

test.describe('Dialog', () => {
  test('moves focus to the marked control, keeps Tab inside and wraps both ways', async ({
    page,
  }) => {
    await openGallery(page)
    const dialog = await openGameDetails(page)
    const save = dialog.getByRole('button', { name: 'Save to favourites' })
    const close = dialog.getByRole('button', { name: 'Close' })

    await expect(save).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(close).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(save).toBeFocused()
    for (let step = 0; step < 6; step += 1) {
      await page.keyboard.press('Tab')
      expect(await hasFocusInside(dialog)).toBe(true)
    }
  })

  test('closes on Escape, returns focus to the opener and unlocks the page', async ({ page }) => {
    await openGallery(page)
    const opener = dialogExamples(page).getByRole('button', { name: 'Open game details' })
    await openGameDetails(page)
    await expect(page.locator('html')).toHaveAttribute(scrollLockAttribute)

    await page.keyboard.press('Escape')

    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(opener).toBeFocused()
    await expect(page.locator('html')).not.toHaveAttribute(scrollLockAttribute)
  })

  test('closes with the close button and returns focus to the opener', async ({ page }) => {
    await openGallery(page)
    const opener = dialogExamples(page).getByRole('button', { name: 'Open game details' })
    const dialog = await openGameDetails(page)

    await dialog.getByRole('button', { name: 'Close' }).click()

    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(opener).toBeFocused()
  })

  test('keeps the page behind from scrolling and in place while open', async ({ page }) => {
    await openGallery(page)
    const heading = page.getByRole('heading', { level: 1, name: 'Component gallery' })
    const headingLeft = (await heading.boundingBox())?.x
    await openGameDetails(page)
    expect((await heading.boundingBox())?.x).toBe(headingLeft)
    const before = await page.evaluate(() => window.scrollY)

    await page.mouse.move(10, 10)
    await page.mouse.wheel(0, 800)
    await page.keyboard.press('PageDown')

    expect(await page.evaluate(() => window.scrollY)).toBe(before)
  })

  test('changes its view to sign-in and back with its name and focus', async ({ page }) => {
    await openGallery(page)
    const dialog = await openGameDetails(page)

    await dialog.getByRole('button', { name: 'Save to favourites' }).click()
    const signIn = page.getByRole('dialog', { name: 'Sign in to save Demo game' })
    await expect(signIn).toBeVisible()
    await expect(signIn.getByRole('textbox', { name: 'Alias' })).toBeFocused()

    await signIn.getByRole('button', { name: 'Back to details' }).click()
    const details = page.getByRole('dialog', { name: 'Demo game' })
    await expect(details).toBeVisible()
    await expect(details.getByRole('button', { name: 'Save to favourites' })).toBeFocused()
    await expect(page.getByRole('dialog')).toHaveCount(1)
  })

  test('goes back from sign-in with the first Escape and closes with the second', async ({
    page,
  }) => {
    await openGallery(page)
    const dialog = await openGameDetails(page)
    await dialog.getByRole('button', { name: 'Save to favourites' }).click()
    await expect(page.getByRole('dialog', { name: 'Sign in to save Demo game' })).toBeVisible()

    await page.keyboard.press('Escape')
    const details = page.getByRole('dialog', { name: 'Demo game' })
    await expect(details).toBeVisible()
    await expect(details.getByRole('button', { name: 'Save to favourites' })).toBeFocused()

    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  test('closes on a backdrop click unless the view turns it off', async ({ page }) => {
    await openGallery(page)
    const dialog = await openGameDetails(page)

    await dialog.getByRole('button', { name: 'Save to favourites' }).click()
    await page.mouse.click(4, 4)
    await expect(page.getByRole('dialog', { name: 'Sign in to save Demo game' })).toBeVisible()

    await page.getByRole('button', { name: 'Back to details' }).click()
    await page.mouse.click(4, 4)
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  test('a click inside the dialog does not close it', async ({ page }) => {
    await openGallery(page)
    const dialog = await openGameDetails(page)

    await dialog.getByText('A demo game for the dialog.').click()

    await expect(dialog).toBeVisible()
  })

  test('opens the menu drawer at the end side and the filters at the start side', async ({
    page,
  }) => {
    await openGallery(page)
    const contentWidth = await readClientWidth(page)

    await dialogExamples(page).getByRole('button', { name: 'Open menu' }).click()
    const menu = page.getByRole('dialog', { name: 'Menu' })
    const menuBox = await menu.boundingBox()
    expect(Math.round((menuBox?.x ?? 0) + (menuBox?.width ?? 0))).toBe(contentWidth)
    await page.keyboard.press('Escape')

    await dialogExamples(page).getByRole('button', { name: 'Open filters' }).click()
    const filters = page.getByRole('dialog', { name: 'Filters' })
    await expect(filters.getByRole('checkbox')).toHaveCount(17)
    expect((await filters.boundingBox())?.x).toBe(0)
  })
})

test.describe('Dialog at changing window sizes', { tag: [ownViewportTag] }, () => {
  test('stays inside the window with no layout fault when the window narrows while open', async ({
    page,
  }) => {
    await setWindowWidth(page, 1600)
    await openGallery(page)
    for (const opener of ['Open game details', 'Open filters', 'Avaa asetukset']) {
      await dialogExamples(page).getByRole('button', { name: opener }).click()
      const dialog = page.getByRole('dialog')
      for (const width of [1600, 768, 402, 280]) {
        await setWindowWidth(page, width)
        const box = await dialog.boundingBox()
        expect(box?.x).toBeGreaterThanOrEqual(0)
        expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width + 0.5)
        expect(await findLayoutFaults(page, 'dialog[open]')).toEqual([])
      }
      await page.keyboard.press('Escape')
      await setWindowWidth(page, 1600)
    }
  })

  test('scrolls its body in a short window and keeps the title and close button visible', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 402, height: 400 })
    await openGallery(page)
    await dialogExamples(page).getByRole('button', { name: 'Open filters' }).click()
    const filters = page.getByRole('dialog', { name: 'Filters' })

    const lastOption = filters.getByRole('checkbox').last()
    await lastOption.focus()
    await expect(lastOption).toBeInViewport()
    await expect(filters.getByRole('heading', { name: 'Filters' })).toBeInViewport()
    await expect(filters.getByRole('button', { name: 'Close filters' })).toBeInViewport()
    expect((await filters.boundingBox())?.height).toBeLessThanOrEqual(400)
  })
})
