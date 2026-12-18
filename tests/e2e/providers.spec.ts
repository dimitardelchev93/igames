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

/**
 * The state of the rail around a focused tile, printed when a tile stays
 * under the fade: the computed scroll padding, the scroll positions, the
 * boxes, the distance that the rail code calculates, and whether the list
 * moves for a whole and for a fractional change of its position.
 */
async function measureRail(tile: Locator) {
  return tile.evaluate((link) => {
    const item = link.closest('li')
    const list = item?.parentElement
    const wrapper = list?.parentElement
    if (!item || !list || !wrapper) return { error: 'no item, list or wrapper' }
    const style = getComputedStyle(list)
    const box = (element: Element | null | undefined) => {
      if (!element) return null
      const { left, right, width } = element.getBoundingClientRect()
      return { left, right, width }
    }
    const scroll = (element: Element | null | undefined) =>
      element
        ? {
            scrollLeft: element.scrollLeft,
            scrollWidth: element.scrollWidth,
            clientWidth: element.clientWidth,
          }
        : null
    const listBox = list.getBoundingClientRect()
    const itemBox = item.getBoundingClientRect()
    const paddingEnd = Number.parseFloat(style.scrollPaddingInlineEnd) || 0
    const paddingStart = Number.parseFloat(style.scrollPaddingInlineStart) || 0
    const start = listBox.left + paddingStart
    const end = listBox.right - paddingEnd
    const codeDistance =
      itemBox.left < start ? itemBox.left - start : itemBox.right > end ? itemBox.right - end : 0
    const before = list.scrollLeft
    list.scrollLeft = before + 10
    const afterWhole = list.scrollLeft
    list.scrollLeft = before + 10.4
    const afterFraction = list.scrollLeft
    list.scrollLeft = before
    return {
      style: {
        scrollPaddingInlineEnd: style.scrollPaddingInlineEnd,
        scrollPaddingRight: style.scrollPaddingRight,
        scrollPaddingInlineStart: style.scrollPaddingInlineStart,
        paddingInlineEnd: style.paddingInlineEnd,
        overflowX: style.overflowX,
        fadeSize: style.getPropertyValue('--rail-fade-size'),
      },
      list: scroll(list),
      wrapper: scroll(wrapper),
      wrapperParent: scroll(wrapper.parentElement),
      boxes: {
        item: box(item),
        list: box(list),
        endFade: box(wrapper.querySelector(':scope > span:last-of-type')),
      },
      codeDistance,
      move: { before, afterWhole, afterFraction, restored: list.scrollLeft },
      focusInItem: item.contains(document.activeElement),
      activeElement: document.activeElement?.tagName ?? null,
    }
  })
}

async function stateOf(tile: Locator, rail: Locator) {
  const [tileBox, railBox] = await Promise.all([boxOf(tile), boxOf(rail)])
  const clearStart = railBox.x
  const clearEnd = railBox.x + railBox.width - fadeWidth
  const clear =
    tileBox.x >= clearStart - tolerance && tileBox.x + tileBox.width <= clearEnd + tolerance
  return { clear, tileStart: tileBox.x, tileEnd: tileBox.x + tileBox.width, clearStart, clearEnd }
}

/**
 * Waits until the focused tile is clear of the fade. When it stays under the
 * fade, the error holds the measured state of the rail as JSON, so a CI log
 * shows it without the trace.
 */
async function expectClearOfTheFade(tile: Locator, rail: Locator, index: number) {
  try {
    await expect
      .poll(async () => (await stateOf(tile, rail)).clear, `tile ${index + 1} is clear of the fade`)
      .toBe(true)
  } catch (error) {
    const state = { ...(await stateOf(tile, rail)), rail: await measureRail(tile) }
    throw new Error(`tile ${index + 1} is not clear of the fade: ${JSON.stringify(state)}`, {
      cause: error,
    })
  }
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
        await expectClearOfTheFade(focused, rail, index)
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
    'step the rail for a mouse, show only where it can move and keep focus away',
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

      await expect(next).toBeVisible()
      await expect(previous).toBeHidden()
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

      await next.click()

      expect(await scrollLeftOf(rail)).toBeGreaterThan(1000)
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
    const gcb = await boxOf(marks.getByRole('img', { name: 'GCB' }))
    const ageLimit = await boxOf(marks.getByRole('img', { name: '18+' }))
    const peluuri = await boxOf(marks.getByText('Peluuri.fi'))

    expect([gcb.width, gcb.height]).toEqual([48, expect.closeTo(27.2, 1)])
    expect([ageLimit.width, ageLimit.height]).toEqual([36, 36])
    expect(ageLimit.x - (gcb.x + gcb.width)).toBeCloseTo(12, 0)
    expect(peluuri.x - (ageLimit.x + ageLimit.width)).toBeCloseTo(12, 0)
    const centres = [gcb, ageLimit, peluuri].map((box) => box.y + box.height / 2)
    for (const centre of centres) expect(centre).toBeCloseTo(centres[1] ?? 0, 0)
    await expect(marks.getByRole('link')).toHaveCount(0)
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
