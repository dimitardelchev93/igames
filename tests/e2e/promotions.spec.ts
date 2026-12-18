import { expect, test, type Locator, type Page } from '@playwright/test'

import { englishDictionary } from '../../src/i18n/dictionaries/en'
import { finnishDictionary } from '../../src/i18n/dictionaries/fi'
import { waitForHydration } from '../helpers/hydration'
import { centreOf, dragBy, restingScrollLeftOf, scrollLeftOf } from '../helpers/mouse-drag'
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

test.describe('Promotion rail input', () => {
  const { regionLabel, listLabel } = englishDictionary.promotions

  test(
    'has no step controls, also while a mouse is over the rail',
    { tag: [ownViewportTag] },
    async ({ page }) => {
      await page.setViewportSize({ width: 1600, height: 900 })
      await page.goto(gamesPagePath)
      await waitForHydration(page)
      const region = regionOf(page, regionLabel)

      await region.hover()
      await expect(region.locator('button')).toHaveCount(4)
      await expect(region.getByRole('group').getByRole('button')).toHaveCount(4)
    },
  )

  test(
    'drags the panels with a mouse, with a grab cursor, and stops only the click of the drag',
    { tag: [ownViewportTag] },
    async ({ page }) => {
      await page.setViewportSize({ width: 1600, height: 900 })
      await page.goto(gamesPagePath)
      await waitForHydration(page)
      const rail = railOf(page, regionLabel, listLabel)
      const arrow = rail.getByRole('link').first()
      const { x, y } = await centreOf(arrow)

      expect(await rail.evaluate((element) => getComputedStyle(element).cursor)).toBe('grab')
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x - 40, y, { steps: 4 })
      expect(await arrow.evaluate((element) => getComputedStyle(element).cursor)).toBe('grabbing')
      await page.mouse.move(x - 120, y, { steps: 8 })
      await page.mouse.up()

      expect(await scrollLeftOf(rail)).toBeGreaterThan(0)
      await expect(page).toHaveURL(new RegExp(`${gamesPagePath}$`))
      expect(await rail.evaluate((element) => getComputedStyle(element).cursor)).toBe('grab')
    },
  )

  test.describe('after a drag', { tag: [ownViewportTag] }, () => {
    /**
     * Opens the rail at 1600 px and reads the target of each dot: with reduced
     * motion a press on a dot moves the row there at once.
     */
    async function openRail(page: Page) {
      await page.setViewportSize({ width: 1600, height: 900 })
      await page.goto(gamesPagePath)
      await waitForHydration(page)
      const region = regionOf(page, regionLabel)
      const rail = railOf(page, regionLabel, listLabel)
      const dots = region.getByRole('group').getByRole('button')
      const motion = await page.evaluate(
        () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      )
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const targets: number[] = []
      for (const index of [0, 1, 2, 3, 0]) {
        await dots.nth(index).click()
        targets[index] = await scrollLeftOf(rail)
      }
      await page.emulateMedia({ reducedMotion: motion ? 'reduce' : 'no-preference' })
      await page.mouse.move(0, 0)
      const firstPanel = await centreOf(rail.getByRole('listitem').first())
      return { rail, dots, firstPanel, targets }
    }

    test('a slow drag glides to the nearest dot target and marks its dot', async ({ page }) => {
      const { rail, dots, firstPanel, targets } = await openRail(page)
      expect(new Set(targets).size).toBe(4)

      await dragBy(page, firstPanel, -((targets[1] ?? 0) + 40), 'rest')

      expect(await restingScrollLeftOf(rail)).toBe(targets[1])
      await expect(dots.nth(1)).toHaveAttribute('aria-current', 'true')
      await expect(page).toHaveURL(new RegExp(`${gamesPagePath}$`))
    })

    test('a flick glides on to a target ahead of it', async ({ page }) => {
      const { rail, dots, firstPanel, targets } = await openRail(page)

      await dragBy(page, firstPanel, -80, 'flick')

      const resting = await restingScrollLeftOf(rail)
      expect(targets.slice(1)).toContain(resting)
      await expect(dots.nth(targets.indexOf(resting))).toHaveAttribute('aria-current', 'true')
    })

    test('a press stops the glide at once, where the row is', async ({ page }) => {
      const { rail, firstPanel } = await openRail(page)

      await dragBy(page, firstPanel, -80, 'flick')
      await page.mouse.down()
      const stopped = await scrollLeftOf(rail)

      expect(await restingScrollLeftOf(rail)).toBe(stopped)
      await page.mouse.up()
      expect(await rail.getAttribute('style')).toBeNull()
    })

    test('goes to the target at once with reduced motion', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const { rail, dots, firstPanel, targets } = await openRail(page)

      await dragBy(page, firstPanel, -((targets[1] ?? 0) + 40), 'flick')

      expect(await scrollLeftOf(rail)).toBe(targets[1])
      expect(await rail.getAttribute('data-coasting')).toBeNull()
      await expect(dots.nth(1)).toHaveAttribute('aria-current', 'true')
    })

    test('a press on the first dot brings the row back to the exact start', async ({ page }) => {
      const { rail, dots, firstPanel } = await openRail(page)

      await dragBy(page, firstPanel, -400, 'rest')
      expect(await restingScrollLeftOf(rail)).toBeGreaterThan(0)
      await dots.first().click()

      await expect.poll(() => scrollLeftOf(rail)).toBe(0)
      await expect(dots.first()).toHaveAttribute('aria-current', 'true')
    })
  })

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

  for (const width of [1600, 402, 280, 2560]) {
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
