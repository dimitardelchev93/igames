import { expect, test } from '@playwright/test'

import { gallerySection, openGallery } from '../../helpers/gallery'

test.describe('Gallery primitives', () => {
  test('NavLink marks the current page and shows its dot only there', async ({ page }) => {
    await openGallery(page)
    const header = gallerySection(page, 'NavLink').getByRole('navigation', {
      name: 'Header navigation example',
    })
    const dotColour = (name: string) =>
      header
        .getByRole('link', { name, exact: true })
        .locator('span')
        .first()
        .evaluate((dot) => getComputedStyle(dot).backgroundColor)

    await expect(header.getByRole('link', { name: 'Casino', exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(await dotColour('Casino')).toBe('rgb(138, 43, 226)')
    expect(await dotColour('Rewards')).toBe('rgba(0, 0, 0, 0)')
  })

  test('Badge shows 99+ above 99 and nothing at 0', async ({ page }) => {
    await openGallery(page)
    const section = gallerySection(page, 'Badge')

    await expect(section.getByText('99+', { exact: true })).toBeVisible()
    await expect(section.getByText('250 new rewards')).toBeAttached()
    await expect(section.getByText('No new rewards')).toHaveCount(0)
  })

  test('Avatar keeps 40 px with initials and as a placeholder', async ({ page }) => {
    await openGallery(page)
    const section = gallerySection(page, 'Avatar')

    for (const name of ['Account of AP', 'Account']) {
      const box = await section.getByRole('img', { name, exact: true }).boundingBox()
      expect(box).toMatchObject({ width: 40, height: 40 })
    }
  })

  test('ProgressBar is a named 5 px bar with its value', async ({ page }) => {
    await openGallery(page)
    const bar = gallerySection(page, 'ProgressBar')
      .getByRole('progressbar', { name: 'Experience to level 8', exact: true })
      .first()

    await expect(bar).toHaveAttribute('value', '82')
    await expect(bar).toHaveAttribute('aria-valuetext', '82%')
    expect((await bar.boundingBox())?.height).toBe(5)
  })

  test('Chip toggles move the selection with the keyboard', async ({ page }) => {
    await openGallery(page)
    const chips = gallerySection(page, 'Chip').getByRole('list', {
      name: 'Demo categories',
      exact: true,
    })
    const slots = chips.getByRole('button', { name: 'Slots' })

    await chips.getByRole('button', { name: 'All' }).focus()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(slots).toBeFocused()
    await page.keyboard.press('Enter')

    await expect(slots).toHaveAttribute('aria-pressed', 'true')
    await expect(chips.getByRole('button', { name: 'All' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect((await slots.boundingBox())?.height).toBe(36)
  })

  test('Checkbox toggles from the row and with Space, and skips a disabled row', async ({
    page,
  }) => {
    await openGallery(page)
    const section = gallerySection(page, 'Checkbox')
    const first = section.getByRole('checkbox', { name: 'Demo supplier 1' })

    await section.getByText('Demo supplier 1').click()
    await expect(first).toBeChecked()
    await page.keyboard.press('Space')
    await expect(first).not.toBeChecked()
    await expect(section.getByRole('checkbox', { name: 'Demo supplier 3' })).toBeDisabled()

    const row = await section.getByText('Demo supplier 1').locator('..').boundingBox()
    const box = await first.boundingBox()
    expect(row?.height).toBeGreaterThanOrEqual(38)
    expect(box).toMatchObject({ width: 16, height: 16 })
  })

  test('Select changes its value and keeps the reference height', async ({ page }) => {
    await openGallery(page)
    const select = gallerySection(page, 'Select').getByRole('combobox', {
      name: 'Sort',
      exact: true,
    })

    await select.selectOption('Newest')

    await expect(select).toHaveValue('Newest')
    expect((await select.boundingBox())?.height).toBe(42)
  })

  test('TextField shows and hides a password and links its error', async ({ page }) => {
    await openGallery(page)
    const section = gallerySection(page, 'TextField')
    const password = section.getByLabel('Password', { exact: true })
    const toggle = section.getByRole('button', { name: 'Show password' })

    await password.fill('secret7')
    await toggle.focus()
    await page.keyboard.press('Enter')
    await expect(password).toHaveAttribute('type', 'text')
    await expect(section.getByRole('button', { name: 'Hide password' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    const invalid = section.getByRole('textbox', { name: 'Alias, with an error' })
    await expect(invalid).toHaveAttribute('aria-invalid', 'true')
    await expect(invalid).toHaveAccessibleDescription('The alias must have at least 3 characters.')
  })

  test('Notice appears as a status message after an action', async ({ page }) => {
    await openGallery(page)
    const section = gallerySection(page, 'Notice')

    await section.getByRole('button', { name: 'Open Live casino' }).click()

    await expect(section.getByRole('status').filter({ hasText: 'Not available yet' })).toBeVisible()
    await expect(section.getByRole('alert')).toContainText('Not saved')
  })
})
