import { expect, test, type Locator, type Page } from '@playwright/test'

import { englishDictionary } from '../../src/i18n/dictionaries/en'
import { finnishDictionary } from '../../src/i18n/dictionaries/fi'
import { waitForHydration } from '../helpers/hydration'
import { findLayoutFaults, setWindowWidth } from '../helpers/layout'
import { gamesPagePath } from '../helpers/routes'
import { chromiumOnlyTag, ownViewportTag } from '../helpers/tags'
import { setRootFontSize } from '../helpers/text-size'

const pages = [
  { language: 'en', path: gamesPagePath, text: englishDictionary.providers, heading: 'Providers' },
  {
    language: 'fi',
    path: `/fi${gamesPagePath}`,
    text: finnishDictionary.providers,
    heading: 'Pelin\u00adtarjoajat',
  },
] as const

const fadeWidth = 59
const tolerance = 0.5

type Box = Readonly<{ x: number; y: number; width: number; height: number }>

async function boxOf(locator: Locator): Promise<Box> {
  const box = await locator.boundingBox()
  if (!box) throw new Error('The element has no box')
  return box
}

function railOf(page: Page, heading: string): Locator {
  return page.getByRole('region', { name: heading }).getByRole('list', { name: heading })
}

/**
 * Stops every request to another origin and records its address, so no test
 * loads a provider site.
 */
async function stopForeignRequests(page: Page, baseURL: string | undefined): Promise<string[]> {
  const origin = new URL(baseURL ?? 'http://localhost').origin
  const stopped: string[] = []
  await page.context().route(
    (url) => url.origin !== origin,
    async (route) => {
      stopped.push(route.request().url())
      await route.abort()
    },
  )
  return stopped
}

async function scrollLeftOf(rail: Locator): Promise<number> {
  return rail.evaluate((element) => element.scrollLeft)
}

for (const { language, path, text, heading } of pages) {
  test.describe(`Providers panel in ${language}`, () => {
    test('opens each provider website in a new tab with no opener and says so', async ({
      page,
    }) => {
      await page.goto(path)
      const rail = railOf(page, heading)

      await expect(rail.getByRole('link')).toHaveCount(18)
      const external = rail.locator('a[target="_blank"]')
      await expect(external).toHaveCount(17)
      const links = await external.evaluateAll((anchors) =>
        anchors.map((anchor) => ({
          name: anchor.getAttribute('aria-label') ?? '',
          href: anchor.getAttribute('href') ?? '',
          rel: anchor.getAttribute('rel'),
        })),
      )
      for (const link of links) {
        expect(new URL(link.href).protocol, link.name).toBe('https:')
        expect(link.rel, link.name).toBe('noopener noreferrer')
        expect(link.name).toMatch(
          new RegExp(`${text.opensInNewTab.replace('{name}', '.+').replace(/[()]/g, '\\$&')}$`),
        )
      }
    })

    test('opens a provider in a new tab and keeps this page, with the foreign page stopped', async ({
      page,
      baseURL,
    }) => {
      const stopped = await stopForeignRequests(page, baseURL)
      await page.goto(path)
      await waitForHydration(page)
      const pageAddress = page.url()
      const redTiger = railOf(page, heading).getByRole('link', {
        name: text.opensInNewTab.replace('{name}', 'Red Tiger'),
      })

      const [popup] = await Promise.all([page.waitForEvent('popup'), redTiger.click()])
      await expect.poll(() => stopped).toContain('https://redtiger.com/')
      expect(await popup.evaluate(() => window.opener === null)).toBe(true)

      expect(page.url()).toBe(pageAddress)
      expect(stopped.every((address) => !address.startsWith(new URL(pageAddress).origin))).toBe(
        true,
      )
    })

    test('sends the One Game placeholder to the catalogue in this language, in the same tab', async ({
      page,
    }) => {
      await page.goto(path)
      const oneGame = railOf(page, heading).getByRole('link', { name: 'One Game', exact: true })

      await expect(oneGame).not.toHaveAttribute('target')
      await oneGame.click()

      await expect(page).toHaveURL(`${path}?suppliers=one-game`)
    })

    test('brings each focused tile fully into view, clear of the fade', async ({ page }) => {
      await page.goto(path)
      await waitForHydration(page)
      const rail = railOf(page, heading)
      const links = rail.getByRole('link')

      async function expectFocusedAndClear(index: number) {
        const focused = links.nth(index)
        await expect(focused).toBeFocused()
        await expect
          .poll(
            async () => {
              const [tile, track] = await Promise.all([boxOf(focused), boxOf(rail)])
              return (
                tile.x >= track.x - tolerance &&
                tile.x + tile.width <= track.x + track.width - fadeWidth + tolerance
              )
            },
            `tile ${index + 1} is clear of the fade`,
          )
          .toBe(true)
      }

      await links.first().focus()
      await expectFocusedAndClear(0)
      for (let index = 1; index < 18; index += 1) {
        await page.keyboard.press('Tab')
        await expectFocusedAndClear(index)
      }
    })
  })
}

test.describe('Providers rail controls', () => {
  test(
    'step the rail for a mouse, show only on hover where it can move and keep focus away',
    { tag: [ownViewportTag] },
    async ({ page }) => {
      await page.setViewportSize({ width: 1600, height: 900 })
      await page.goto(gamesPagePath)
      await waitForHydration(page)
      const rail = railOf(page, 'Providers')
      const region = page.getByRole('region', { name: 'Providers' })
      const next = region.locator('button', { hasText: englishDictionary.providers.next })
      const previous = region.locator('button', { hasText: englishDictionary.providers.previous })
      const farthest = await rail.evaluate((element) => element.scrollWidth - element.clientWidth)

      await rail.scrollIntoViewIfNeeded()
      await page.mouse.move(0, 0)
      await expect(next).toBeHidden()
      await expect(previous).toBeHidden()
      const before = await boxOf(rail)
      await rail.hover()
      await expect(next).toBeVisible()
      await expect(previous).toBeHidden()
      expect(await boxOf(rail)).toEqual(before)
      await expect(region.getByRole('button')).toHaveCount(0)

      await next.click()
      await expect.poll(() => scrollLeftOf(rail)).toBeGreaterThan(farthest / 2)
      await expect(previous).toBeVisible()
      expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe('BUTTON')

      await next.click()
      await expect.poll(() => scrollLeftOf(rail)).toBeCloseTo(farthest, 0)
      await expect(next).toBeHidden()

      await previous.click()
      await expect.poll(() => scrollLeftOf(rail)).toBeLessThan(farthest / 2)
      await expect(next).toBeVisible()

      await previous.click()
      await expect.poll(() => scrollLeftOf(rail)).toBe(0)
      await expect(previous).toBeHidden()
    },
  )

  test.describe('on a touch screen', { tag: [chromiumOnlyTag, ownViewportTag] }, () => {
    test.use({ viewport: { width: 402, height: 874 }, hasTouch: true, isMobile: true })

    test('shows no controls and lets the rail scroll inside itself', async ({ page }) => {
      await page.goto(gamesPagePath)
      await waitForHydration(page)
      const rail = railOf(page, 'Providers')
      const region = page.getByRole('region', { name: 'Providers' })

      await expect(
        region.locator('button', { hasText: englishDictionary.providers.next }),
      ).toBeHidden()
      expect(await rail.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true)
      await rail.evaluate((element) => element.scrollBy({ left: 400, behavior: 'instant' }))
      expect(await scrollLeftOf(rail)).toBeGreaterThan(0)
      expect(await page.evaluate(() => window.scrollX)).toBe(0)
    })
  })

  test(
    'steps at once when the motion preference asks for less motion',
    { tag: [ownViewportTag] },
    async ({ page }) => {
      await page.setViewportSize({ width: 1600, height: 900 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(gamesPagePath)
      await waitForHydration(page)
      const rail = railOf(page, 'Providers')
      const next = page
        .getByRole('region', { name: 'Providers' })
        .locator('button', { hasText: englishDictionary.providers.next })

      await rail.hover()
      await next.click()

      expect(await scrollLeftOf(rail)).toBeGreaterThan(1000)
    },
  )

  test(
    'lets a mouse drag the rail and stops only the click of a real drag',
    { tag: [ownViewportTag] },
    async ({ page }) => {
      await page.setViewportSize({ width: 1600, height: 900 })
      await page.goto(gamesPagePath)
      await waitForHydration(page)
      const rail = railOf(page, 'Providers')
      await rail.scrollIntoViewIfNeeded()
      const oneGameLink = rail.getByRole('link', { name: 'One Game', exact: true })
      const start = await boxOf(oneGameLink)
      const pageAddress = page.url()
      /**
       * The internal tile under the fade, past the next control that shows on
       * hover: a click that the drag fails to stop would navigate.
       */
      const track = await boxOf(rail)
      const x = track.x + track.width - 6
      const y = start.y + start.height / 2
      expect(x).toBeGreaterThan(start.x)

      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x - 100, y, { steps: 5 })
      await page.mouse.move(x - 300, y + 40, { steps: 5 })
      await page.mouse.up()

      expect(await scrollLeftOf(rail)).toBe(300)
      expect(Number.isInteger(await scrollLeftOf(rail))).toBe(true)
      expect(page.url()).toBe(pageAddress)
      expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe('A')

      const oneGame = await boxOf(oneGameLink)
      const oneGameX = oneGame.x + oneGame.width / 2
      const oneGameY = oneGame.y + oneGame.height / 2
      await page.mouse.move(oneGameX, oneGameY)
      await page.mouse.down()
      await page.mouse.move(oneGameX - 2, oneGameY + 1)
      await page.mouse.up()
      await expect(page).toHaveURL(`${gamesPagePath}?suppliers=one-game`)
    },
  )
})

test.describe('Providers panel geometry', { tag: [chromiumOnlyTag, ownViewportTag] }, () => {
  for (const { language, path, heading } of pages) {
    test(`matches the reference at 1600 px in ${language}`, async ({ page }) => {
      await page.setViewportSize({ width: 1600, height: 1000 })
      await page.goto(path)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: heading })
      const rail = railOf(page, heading)
      const tiles = rail.getByRole('link')

      const panel = await boxOf(region.locator(':scope > *').first())
      expect(panel.width).toBeCloseTo(1280, 0)
      expect(panel.height).toBeCloseTo(220.6, 0)

      const track = await boxOf(rail)
      expect(track.width).toBeCloseTo(1187, 0)
      expect(track.height).toBeCloseTo(75.6, 0)

      const boxes = await Promise.all(
        Array.from({ length: 18 }, (_, index) => boxOf(tiles.nth(index))),
      )
      for (const tile of boxes) {
        expect(tile.width).toBeCloseTo(112, 0)
        expect(tile.height).toBeCloseTo(58, 0)
      }
      const fullyVisible = boxes.filter(
        (tile) =>
          tile.x >= track.x - tolerance && tile.x + tile.width <= track.x + track.width + tolerance,
      )
      expect(fullyVisible).toHaveLength(9)
      const tenthStart = boxes.slice(9, 10).map((tile) => tile.x)
      expect(tenthStart).toEqual([expect.any(Number)])
      expect(
        tenthStart.every(
          (x) => x < track.x + track.width && x >= track.x + track.width - fadeWidth,
        ),
        'the tenth tile starts under the fade',
      ).toBe(true)
    })
  }

  test('keeps the footer marks in reference order, size and gap at 1600 px', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 1000 })
    await page.goto(gamesPagePath)
    const marks = page.getByRole('list', { name: englishDictionary.footer.marksLabel })
    const gcb = await boxOf(marks.getByRole('img', { name: /^GCB / }))
    const ageLimit = await boxOf(marks.getByRole('img', { name: /^18\+ / }))
    const peluuri = await boxOf(marks.getByRole('link', { name: /^Peluuri\.fi / }))

    expect([gcb.width, gcb.height]).toEqual([48, expect.closeTo(27.2, 1)])
    expect([ageLimit.width, ageLimit.height]).toEqual([36, 36])
    expect(ageLimit.x - (gcb.x + gcb.width)).toBeCloseTo(12, 0)
    expect(peluuri.x - (ageLimit.x + ageLimit.width)).toBeCloseTo(12, 0)
    const centres = [gcb, ageLimit, peluuri].map((box) => box.y + box.height / 2)
    for (const centre of centres) expect(centre).toBeCloseTo(centres[1] ?? 0, 0)
    await expect(marks.getByRole('link')).toHaveCount(3)
    await expect(marks.getByRole('button')).toHaveCount(0)
  })

  for (const { language, path, heading } of pages) {
    test(`keeps the panel whole at 200% text from 280 to 3840 px in ${language}`, async ({
      page,
    }) => {
      await page.goto(path)
      await setRootFontSize(page, '200%')
      const region = page.getByRole('region', { name: heading })
      const headingElement = region.getByRole('heading', { level: 2 })

      for (const width of [280, 320, 402, 768, 1024, 1600, 2560, 3840]) {
        await setWindowWidth(page, width)
        expect(await findLayoutFaults(page, 'body'), `${width} px`).toEqual([])
        expect(
          await headingElement.evaluate((element) => element.scrollWidth <= element.clientWidth),
          `the heading fits at ${width} px`,
        ).toBe(true)
        await expect(region.getByRole('link')).toHaveCount(18)
      }
    })
  }
})
