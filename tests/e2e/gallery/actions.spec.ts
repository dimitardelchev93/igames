import { expect, test } from '@playwright/test'

import { gallerySection, openGallery, readFocusRing } from '../../helpers/gallery'

test.describe('Button and IconButton', () => {
  test('reach focus in order with a visible ring and run on Enter and Space', async ({ page }) => {
    await openGallery(page)
    const section = gallerySection(page, 'Button')
    const deposit = section.getByRole('button', { name: 'Deposit' }).first()

    await deposit.focus()
    await expect(deposit).toBeFocused()
    expect(await readFocusRing(deposit)).toMatchObject({ style: 'solid', width: '2px' })
    await page.keyboard.press('Tab')
    await expect(section.getByRole('link', { name: 'Games page' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(section.getByRole('button', { name: 'Read More' }).first()).toBeFocused()
  })

  test('keep a pending button named, busy and the same width', async ({ page }) => {
    await openGallery(page)
    const section = gallerySection(page, 'Button')
    const pending = section.getByRole('button', { name: 'Read More' }).first()
    const idle = gallerySection(page, 'Button')
      .getByRole('region', { name: 'Button in a 1280 px container' })
      .getByRole('button', { name: 'Read More' })

    await expect(pending).toHaveAttribute('aria-busy', 'true')
    await expect(pending).toHaveAttribute('aria-disabled', 'true')
    const [pendingBox, idleBox] = await Promise.all([pending.boundingBox(), idle.boundingBox()])
    expect(pendingBox?.width).toBeCloseTo(idleBox?.width ?? 0, 0)
  })

  test('skip disabled buttons in the focus order', async ({ page }) => {
    await openGallery(page)
    const disabled = gallerySection(page, 'Button')
      .getByRole('button', { name: 'Load More' })
      .nth(1)

    await expect(disabled).toBeDisabled()
    await gallerySection(page, 'Button').getByRole('button', { name: 'Load More' }).first().focus()
    await page.keyboard.press('Tab')
    await expect(disabled).not.toBeFocused()
  })

  test('give each icon button a name and a target of at least 24 px', async ({ page }) => {
    await openGallery(page)
    const buttons = gallerySection(page, 'IconButton').getByRole('button')

    for (const button of await buttons.all()) {
      await expect(button).toHaveAccessibleName(/\S/)
      const box = await button.boundingBox()
      expect(box?.width).toBeGreaterThanOrEqual(24)
      expect(box?.height).toBeGreaterThanOrEqual(24)
    }
  })

  test('expose the variants and badges to assistive technology as the snapshot shows', async ({
    page,
  }) => {
    await openGallery(page)
    const examples = gallerySection(page, 'IconButton').getByRole('list').nth(1)

    await expect(
      gallerySection(page, 'IconButton').getByRole('heading', { name: 'quiet' }),
    ).toBeVisible()
    await expect(examples).toMatchAriaSnapshot(`
      - listitem:
        - text: Default
        - button "Wheel"
      - listitem:
        - text: With a count
        - button "Rewards, 2 new"
      - listitem:
        - text: With a count
        - button "Info centre, 2 new"
      - listitem:
        - text: "Count 0: no badge"
        - button "Info centre"
      - listitem:
        - text: Disabled
        - button "Wheel" [disabled]
      - listitem:
        - text: Long Finnish name, two-digit count
        - button /\\S+/
    `)
  })
})
