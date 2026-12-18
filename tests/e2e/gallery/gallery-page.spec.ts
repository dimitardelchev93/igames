import { expect, test } from '@playwright/test'

import { findAccessibilityViolations } from '../../helpers/accessibility'
import { galleryFrame, openGallery } from '../../helpers/gallery'
import { findLayoutFaults, setWindowWidth } from '../../helpers/layout'
import { setRootFontSize } from '../../helpers/text-size'

const galleryCheckWidths = [280, 402, 768, 1280, 1600] as const

/**
 * The ids of the gallery sections, in page order. The gallery takes them from
 * its foundation and entry lists, which a test cannot load, so a test below
 * compares this list with the gallery navigation: a new section fails it
 * until it gets its own rule test here.
 */
const gallerySectionIds = [
  'type',
  'spacing',
  'colours',
  'lines',
  'icons',
  'nav-link',
  'button',
  'icon-button',
  'badge',
  'avatar',
  'progress-bar',
  'carousel-dots',
  'rail',
  'chip',
  'checkbox',
  'select',
  'text-field',
  'notice',
  'dialog',
  'popover',
  'divider',
  'promotions',
  'article',
  'page-texture',
  'header',
  'account',
  'footer-foundations',
  'footer',
  'providers',
  'catalogue',
] as const

/**
 * The number of parts of a section whose text on pixels is more than one
 * check measures within the limit. Each part runs the rules on the whole
 * section and measures its share of that text.
 */
const pixelSharesOfSection: Readonly<Partial<Record<(typeof gallerySectionIds)[number], number>>> =
  {
    rail: 5,
    promotions: 7,
    providers: 2,
  }

/**
 * The most text targets that one check measures on pixels. One measurement
 * takes up to a second in WebKit, so a larger share risks the time limit.
 */
const pixelTargetLimit = 10

test.describe('Component gallery automated rules', () => {
  for (const id of gallerySectionIds) {
    const parts = pixelSharesOfSection[id] ?? 1

    for (let part = 0; part < parts; part += 1) {
      const name =
        parts > 1 ? `the ${id} section, part ${part + 1} of ${parts},` : `the ${id} section`

      test(`${name} passes the automated rules`, async ({ page }) => {
        await openGallery(page)

        expect(
          await findAccessibilityViolations(page, {
            include: `#${id}`,
            pixelShare: { part, parts },
            pixelTargetLimit,
          }),
        ).toEqual([])
      })
    }
  }

  test('the parts outside the sections pass the automated rules', async ({ page }) => {
    await openGallery(page)

    expect(
      await findAccessibilityViolations(page, {
        exclude: gallerySectionIds.map((id) => `#${id}`),
        pixelTargetLimit,
      }),
    ).toEqual([])
  })

  test('has a rule test for each section of the gallery navigation', async ({ page }) => {
    await openGallery(page)
    const navigationIds = await page
      .getByRole('navigation', { name: 'Gallery sections' })
      .getByRole('link')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href')?.replace(/^#/, '')))

    expect(navigationIds).toEqual([...gallerySectionIds])
  })
})

test.describe('Component gallery', () => {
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
