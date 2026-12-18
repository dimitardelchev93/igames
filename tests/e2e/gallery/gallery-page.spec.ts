import { expect, test } from '@playwright/test'

import { findAccessibilityViolations } from '../../helpers/accessibility'
import { galleryFrame, openGallery } from '../../helpers/gallery'
import { findLayoutFaults, setWindowWidth } from '../../helpers/layout'
import { setRootFontSize } from '../../helpers/text-size'

const galleryCheckWidths = [280, 402, 768, 1280, 1600] as const

test.describe('Component gallery', () => {
  test('passes the automated rules', async ({ page }) => {
    /**
     * Text on a gradient, an image or under a rail fade is measured on its
     * pixels, one screenshot each, and the gallery shows such text in every
     * width frame, so this check takes longer than the default limit.
     */
    test.setTimeout(90_000)
    await openGallery(page)

    expect(await findAccessibilityViolations(page)).toEqual([])
  })

  test('has one section for each foundation and primitive and four width frames for each part that uses them', async ({
    page,
  }) => {
    await openGallery(page)

    for (const title of [
      'Type',
      'Spacing',
      'Colours',
      'Lines, radius and shadows',
      'Icons',
      'NavLink',
      'Button',
      'IconButton',
      'Badge',
      'Avatar',
      'ProgressBar',
      'CarouselDots',
      'Chip',
      'Checkbox',
      'Select',
      'TextField',
      'Notice',
      'Dialog',
      'Popover',
      'Divider',
      'Header',
      'Footer and providers foundations',
    ]) {
      await expect(page.getByRole('heading', { level: 2, name: title, exact: true })).toBeVisible()
    }
    for (const title of [
      'Button',
      'IconButton',
      'ProgressBar',
      'CarouselDots',
      'Chip',
      'Divider',
    ]) {
      for (const width of [280, 402, 768, 1280]) {
        await expect(galleryFrame(page, title, width)).toBeAttached()
      }
    }
  })

  test('links each section in the navigation to a section with that ID and heading', async ({
    page,
  }) => {
    await openGallery(page)
    const links = await page
      .getByRole('navigation', { name: 'Gallery sections' })
      .getByRole('link')
      .evaluateAll((elements) =>
        elements.map((link) => ({
          href: link.getAttribute('href') ?? '',
          name: link.textContent ?? '',
        })),
      )

    expect(links.map(({ name }) => name).slice(0, 5)).toEqual([
      'Type',
      'Spacing',
      'Colours',
      'Lines, radius and shadows',
      'Icons',
    ])
    for (const { href, name } of links) {
      expect(href).toMatch(/^#[\w-]+$/)
      const section = page.locator(`[id="${href.slice(1)}"]`)
      await expect(section).toHaveCount(1)
      await expect(section).toHaveRole('region')
      await expect(section).toHaveAccessibleName(name)
      await expect(section.getByRole('heading', { level: 2, name, exact: true })).toBeVisible()
    }
  })

  test('has no layout fault at each check width', async ({ page }) => {
    await openGallery(page)
    const faults: string[] = []

    for (const width of galleryCheckWidths) {
      await setWindowWidth(page, width)
      faults.push(...(await findLayoutFaults(page, 'body')).map((fault) => `${width}: ${fault}`))
    }

    expect(faults).toEqual([])
  })

  test('has no layout fault with the root font size at 200%', async ({ page }) => {
    await openGallery(page)
    await setRootFontSize(page, '200%')
    const faults: string[] = []

    for (const width of [402, 1600]) {
      await setWindowWidth(page, width)
      faults.push(...(await findLayoutFaults(page, 'body')).map((fault) => `${width}: ${fault}`))
    }

    expect(faults).toEqual([])
  })
})
