import { expect, test, type Locator, type Page } from '@playwright/test'

import { englishDictionary } from '../../src/i18n/dictionaries/en'
import { finnishDictionary } from '../../src/i18n/dictionaries/fi'
import { waitForHydration } from '../helpers/hydration'
import { gamesPagePath } from '../helpers/routes'
import { chromiumOnlyTag, ownViewportTag } from '../helpers/tags'

const pages = [
  { language: 'en', path: gamesPagePath, text: englishDictionary.promotions, catalogue: '' },
  {
    language: 'fi',
    path: `/fi${gamesPagePath}`,
    text: finnishDictionary.promotions,
    catalogue: '/fi',
  },
] as const

function regionOf(page: Page, label: string): Locator {
  return page.getByRole('region', { name: label })
}

function railOf(page: Page, regionLabel: string, listLabel: string): Locator {
  return regionOf(page, regionLabel).getByRole('list', { name: listLabel })
}

async function scrollLeftOf(rail: Locator): Promise<number> {
  return rail.evaluate((element) => element.scrollLeft)
}

/**
 * The scroll position of the rail when it has moved away from `from` and
 * stopped: two reads 150 ms apart that give the same value, which is not
 * `from`. A smooth scroll can start late under load, so equal reads at the
 * old position do not count as a stop.
 */
async function settledScrollLeftOf(rail: Locator, from: number): Promise<number> {
  let previous = Number.NaN
  await expect
    .poll(
      async () => {
        const current = await scrollLeftOf(rail)
        const settled = current === previous && current !== from
        previous = current
        return settled
      },
      { intervals: [150] },
    )
    .toBe(true)
  return previous
}

for (const { language, path, text, catalogue } of pages) {
  test.describe(`Promotion rail in ${language}`, () => {
    test('shows four panels and leads each link to its address', async ({ page }) => {
      await page.goto(path)
      const rail = railOf(page, text.regionLabel, text.listLabel)

      await expect(rail.getByRole('listitem')).toHaveCount(4)
      const links = rail.getByRole('link')
      await expect(links).toHaveCount(3)
      expect(
        await links.evaluateAll((anchors) => anchors.map((a) => a.getAttribute('href'))),
      ).toEqual([
        `${catalogue}${gamesPagePath}?category=jackpots`,
        `${catalogue}${gamesPagePath}?suppliers=pragmatic-play`,
        `${catalogue}/promotions/push-pots`,
      ])

      await waitForHydration(page)
      await links.first().click()
      await expect(page).toHaveURL(new RegExp(`${gamesPagePath}\\?category=jackpots$`))
    })

    test('brings a focused arrow into view inside the rail', async ({ page }) => {
      await page.goto(path)
      await waitForHydration(page)
      const rail = railOf(page, text.regionLabel, text.listLabel)
      const last = rail.getByRole('link').last()

      await last.focus()

      await expect(last).toBeInViewport({ ratio: 1 })
      expect(await page.evaluate(() => window.scrollX)).toBe(0)
    })
  })
}

test.describe('Promotion rail controls', () => {
  const { regionLabel, listLabel, next, previous } = englishDictionary.promotions

  test(
    'steps the rail for a mouse and keeps focus away from the controls',
    { tag: [ownViewportTag] },
    async ({ page }) => {
      await page.setViewportSize({ width: 1600, height: 900 })
      await page.goto(gamesPagePath)
      await waitForHydration(page)
      const region = regionOf(page, regionLabel)
      const rail = railOf(page, regionLabel, listLabel)
      const farthest = await rail.evaluate((element) => element.scrollWidth - element.clientWidth)
      expect(farthest).toBeGreaterThan(0)

      await region.hover()
      await region.locator('button', { hasText: next }).click()
      expect(await settledScrollLeftOf(rail, 0)).toBeGreaterThan(0)
      expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe('BUTTON')

      await region.locator('button', { hasText: previous }).click()
      await expect.poll(() => scrollLeftOf(rail)).toBe(0)
    },
  )

  test(
    'steps at once when the motion preference asks for less motion',
    { tag: [ownViewportTag] },
    async ({ page }) => {
      await page.setViewportSize({ width: 1600, height: 900 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(gamesPagePath)
      await waitForHydration(page)
      const region = regionOf(page, regionLabel)
      const rail = railOf(page, regionLabel, listLabel)

      await region.hover()
      await region.locator('button', { hasText: next }).click()

      expect(await scrollLeftOf(rail)).toBeGreaterThan(0)
    },
  )

  test.describe('on a touch screen', { tag: [chromiumOnlyTag, ownViewportTag] }, () => {
    test.use({ viewport: { width: 402, height: 874 }, hasTouch: true, isMobile: true })

    test('shows the next panel in part and scrolls inside the rail', async ({ page }) => {
      await page.goto(gamesPagePath)
      await waitForHydration(page)
      const rail = railOf(page, regionLabel, listLabel)
      const second = await rail.getByRole('listitem').nth(1).boundingBox()

      expect(second?.x ?? 0).toBeLessThan(402)
      await rail.evaluate((element) => element.scrollBy({ left: 300, behavior: 'instant' }))
      expect(await scrollLeftOf(rail)).toBeGreaterThan(0)
      expect(await page.evaluate(() => window.scrollX)).toBe(0)
    })
  })
})

test.describe('Promotion panel geometry', { tag: [chromiumOnlyTag, ownViewportTag] }, () => {
  test('matches the reference at 1600 px', async ({ page }) => {
    const { regionLabel, listLabel } = englishDictionary.promotions
    await page.setViewportSize({ width: 1600, height: 900 })
    await page.goto(gamesPagePath)
    const items = railOf(page, regionLabel, listLabel).getByRole('listitem')

    const boxes = await items.evaluateAll((elements) =>
      elements.map((element) => {
        const { x, width, height } =
          element.firstElementChild?.getBoundingClientRect() ?? new DOMRect()
        return { x, width, height }
      }),
    )
    expect(boxes[0]?.x).toBeCloseTo(160, 0)
    for (const [index, box] of boxes.entries()) {
      expect(box.width).toBeCloseTo(480, 0)
      expect(box.height).toBeCloseTo(185.29, 0)
      expect(box.x - (boxes[0]?.x ?? 0)).toBeCloseTo(index * 512, 0)
    }
  })
})

test.describe('Promotion rail dots', { tag: [ownViewportTag] }, () => {
  const { regionLabel, listLabel, slidesLabel } = englishDictionary.promotions

  for (const width of [1600, 402]) {
    test(`moves the row to each panel and marks its dot at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(gamesPagePath)
      await waitForHydration(page)
      const rail = railOf(page, regionLabel, listLabel)
      const dots = regionOf(page, regionLabel)
        .getByRole('group', { name: slidesLabel })
        .getByRole('button')

      await expect(dots).toHaveCount(4)
      await expect(dots.first()).toHaveAttribute('aria-current', 'true')
      const positions: number[] = []
      for (const index of [1, 2, 3, 0]) {
        const from = await scrollLeftOf(rail)
        await dots.nth(index).click()
        await expect(dots.nth(index)).toHaveAttribute('aria-current', 'true')
        await expect(dots.and(page.locator('[aria-current="true"]'))).toHaveCount(1)
        await expect(dots.nth(index)).toBeFocused()
        positions.push(await settledScrollLeftOf(rail, from))
      }
      expect(positions[0]).toBeGreaterThan(0)
      expect(positions[1]).toBeGreaterThan(positions[0] ?? 0)
      expect(positions[2]).toBeGreaterThan(positions[1] ?? 0)
      expect(positions[3]).toBe(0)
    })
  }

  test('marks the first dot in the server HTML', async ({ page }) => {
    await page.goto(gamesPagePath)
    const firstDot = regionOf(page, regionLabel)
      .getByRole('group', { name: slidesLabel })
      .getByRole('button')
      .first()

    await expect(firstDot).toHaveAttribute('aria-current', 'true')
    await expect(firstDot).toHaveAccessibleName(
      englishDictionary.promotions.slideLabel.replace('{index}', '1').replace('{count}', '4'),
    )
  })
})
