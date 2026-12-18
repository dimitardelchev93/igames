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

type Edges = Readonly<{ start: boolean; end: boolean }>

/** The rail box around the list, and its two fades: the start fade first. */
function fadesOf(rail: Locator) {
  const box = rail.locator('xpath=..')
  const fades = box.locator(':scope > span[aria-hidden="true"]')
  return { box, start: fades.first(), end: fades.last() }
}

/** The rail names the edges with overflow, and only the fade of each such edge shows. */
async function expectFades(rail: Locator, { start, end }: Edges) {
  const fades = fadesOf(rail)
  const names = [start ? 'start' : '', end ? 'end' : ''].filter(Boolean).join(' ')
  await expect(fades.box).toHaveAttribute('data-overflow', names)
  await expect(fades.start).toHaveCSS('opacity', start ? '1' : '0')
  await expect(fades.end).toHaveCSS('opacity', end ? '1' : '0')
}

/** The edges where a part of the first or the last tile is beyond the visible row by more than 1 px. */
async function edgesFromGeometryOf(rail: Locator): Promise<Edges> {
  return rail.evaluate((track) => {
    const rowStart = track.getBoundingClientRect().left + track.clientLeft
    const first = track.firstElementChild?.getBoundingClientRect()
    const last = track.lastElementChild?.getBoundingClientRect()
    return {
      start: first ? first.left < rowStart - 1 : false,
      end: last ? last.right > rowStart + track.clientWidth + 1 : false,
    }
  })
}

/**
 * Counts the scroll events of the track for the time in which the rail can
 * still correct a focus (0.8 s), plus a margin.
 */
async function scrollEventsAfter(rail: Locator, action: () => Promise<void>): Promise<number> {
  await rail.evaluate((track) => {
    Object.assign(track, { scrollEvents: 0 })
    track.addEventListener('scroll', () => {
      Object.assign(track, {
        scrollEvents: (track as unknown as { scrollEvents: number }).scrollEvents + 1,
      })
    })
  })
  await action()
  return rail.evaluate(
    (track) =>
      new Promise<number>((resolve) => {
        window.setTimeout(
          () => resolve((track as unknown as { scrollEvents: number }).scrollEvents),
          1000,
        )
      }),
  )
}

/** The name of the link that a press at a point of the window reaches. */
async function linkAtPoint(page: Page, x: number, y: number): Promise<string | null> {
  return page.evaluate(
    ([pointX, pointY]) =>
      document.elementFromPoint(pointX, pointY)?.closest('a')?.getAttribute('aria-label') ?? null,
    [x, y] as const,
  )
}

/** Which fades show now, from their painted opacity. */
async function visibleFadesOf(rail: Locator): Promise<Edges> {
  const fades = fadesOf(rail)
  const [start, end] = await Promise.all(
    [fades.start, fades.end].map((fade) =>
      fade.evaluate((element) => Number(getComputedStyle(element).opacity) > 0),
    ),
  )
  return { start: start ?? false, end: end ?? false }
}

/**
 * The scroll range and the place of each tile in the row, independent of
 * the scroll position: these must not change while the fades come and go.
 */
async function rowGeometryOf(rail: Locator) {
  return rail.evaluate((track) => {
    const left = track.getBoundingClientRect().left
    return {
      scrollWidth: track.scrollWidth,
      largest: track.scrollWidth - track.clientWidth,
      tileStarts: Array.from(track.children, (item) =>
        Math.round((item.getBoundingClientRect().left - left + track.scrollLeft) * 10),
      ),
    }
  })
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

    test('moves each focused tile clear of each fade that shows, with Tab and Shift+Tab', async ({
      page,
    }) => {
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
              const [tile, track, fades] = await Promise.all([
                boxOf(focused),
                boxOf(rail),
                visibleFadesOf(rail),
              ])
              const start = track.x + (fades.start ? fadeWidth : 0)
              const end = track.x + track.width - (fades.end ? fadeWidth : 0)
              return tile.x >= start - tolerance && tile.x + tile.width <= end + tolerance
            },
            `tile ${index + 1} is clear of each fade that shows`,
          )
          .toBe(true)
      }

      await links.first().focus()
      await expectFocusedAndClear(0)
      for (let index = 1; index < 18; index += 1) {
        await page.keyboard.press('Tab')
        await expectFocusedAndClear(index)
      }
      await expectFades(rail, { start: true, end: false })
      for (let index = 16; index >= 0; index -= 1) {
        await page.keyboard.press('Shift+Tab')
        await expectFocusedAndClear(index)
      }
      await expectFades(rail, { start: false, end: true })
    })
  })
}

test.describe('Providers rail without step controls', () => {
  test(
    'has no button in the panel, also while a mouse is over the rail',
    { tag: [ownViewportTag] },
    async ({ page }) => {
      await page.setViewportSize({ width: 1600, height: 900 })
      await page.goto(gamesPagePath)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: 'Providers' })
      const rail = railOf(page, 'Providers')

      await rail.scrollIntoViewIfNeeded()
      await page.mouse.move(0, 0)
      await expect(region.locator('button')).toHaveCount(0)
      const before = await boxOf(rail)
      await rail.hover()
      await expect(region.locator('button')).toHaveCount(0)
      expect(await boxOf(rail)).toEqual(before)
    },
  )

  test.describe('on a touch screen', { tag: [chromiumOnlyTag, ownViewportTag] }, () => {
    test.use({ viewport: { width: 402, height: 874 }, hasTouch: true, isMobile: true })

    test('shows no button and lets the rail scroll inside itself', async ({ page }) => {
      await page.goto(gamesPagePath)
      await waitForHydration(page)
      const rail = railOf(page, 'Providers')
      const region = page.getByRole('region', { name: 'Providers' })

      await expect(region.locator('button')).toHaveCount(0)
      expect(await rail.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true)
      await rail.evaluate((element) => element.scrollBy({ left: 400, behavior: 'instant' }))
      expect(await scrollLeftOf(rail)).toBeGreaterThan(0)
      expect(await page.evaluate(() => window.scrollX)).toBe(0)
    })
  })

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
       * The press starts on the internal tile under the end fade: a click that
       * the drag fails to stop would navigate.
       */
      const track = await boxOf(rail)
      const x = track.x + track.width - 6
      const y = start.y + start.height / 2
      expect(x).toBeGreaterThan(start.x)

      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x - 100, y, { steps: 5 })
      await page.mouse.move(x - 300, y + 40, { steps: 5 })
      /**
       * A pointer that rests before the release ends the drag with no coast,
       * so the next press is a plain click and not the stop of a moving row.
       */
      await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 150)))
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

test.describe('Providers rail overflow fades', { tag: [ownViewportTag] }, () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 })
    await page.goto(gamesPagePath)
    await waitForHydration(page)
    await railOf(page, 'Providers').scrollIntoViewIfNeeded()
  })

  test('shows each fade only while a tile is beyond its edge, with the same row in each state', async ({
    page,
  }) => {
    const rail = railOf(page, 'Providers')
    const fades = fadesOf(rail)
    const geometry = await rowGeometryOf(rail)
    expect(geometry.tileStarts).toHaveLength(18)

    await expectFades(rail, { start: false, end: true })
    for (const fade of [fades.start, fades.end]) {
      const box = await boxOf(fade)
      expect(box.width).toBeCloseTo(fadeWidth, 0)
      await expect(fade).toHaveCSS('pointer-events', 'none')
    }
    const track = await boxOf(rail)
    expect((await boxOf(fades.start)).x).toBeCloseTo(track.x, 0)
    expect((await boxOf(fades.end)).x + fadeWidth).toBeCloseTo(track.x + track.width, 0)

    await rail.evaluate((element) => {
      element.scrollLeft = 3
    })
    await expectFades(rail, { start: false, end: true })
    expect(await rowGeometryOf(rail)).toEqual(geometry)

    const centre = await boxOf(rail)
    await page.mouse.move(centre.x + centre.width / 2, centre.y + centre.height / 2)
    await page.mouse.wheel(500, 0)
    await expect.poll(() => scrollLeftOf(rail)).toBeGreaterThan(100)
    await expectFades(rail, { start: true, end: true })
    expect(await rowGeometryOf(rail)).toEqual(geometry)

    await rail.evaluate((element) => {
      element.scrollLeft = element.scrollWidth
    })
    await expectFades(rail, { start: true, end: false })
    expect(await rowGeometryOf(rail)).toEqual(geometry)

    await page.setViewportSize({ width: 768, height: 900 })
    await expectFades(rail, { start: true, end: true })
    await rail.evaluate((element) => {
      element.scrollLeft = 0
    })
    await expectFades(rail, { start: false, end: true })

    await page.setViewportSize({ width: 1600, height: 900 })
    await rail.evaluate((element) => {
      for (const item of Array.from(element.children).slice(3)) item.remove()
    })
    await expectFades(rail, { start: false, end: false })
  })

  test('opens a link under each fade with a click, and a drag moves the row and the fades', async ({
    page,
    baseURL,
  }) => {
    const stopped = await stopForeignRequests(page, baseURL)
    const rail = railOf(page, 'Providers')
    const track = await boxOf(rail)
    const y = track.y + track.height / 2

    expect(await linkAtPoint(page, track.x + track.width - 6, y)).toBe('One Game')
    await page.mouse.click(track.x + track.width - 6, y)
    await expect(page).toHaveURL(`${gamesPagePath}?suppliers=one-game`)
    await page.goBack()
    await waitForHydration(page)

    const again = railOf(page, 'Providers')
    await again.scrollIntoViewIfNeeded()
    await again.evaluate((element) => {
      element.scrollLeft = element.scrollWidth
    })
    await expectFades(again, { start: true, end: false })
    const row = await boxOf(again)
    expect(await linkAtPoint(page, row.x + 6, row.y + row.height / 2)).toBe(
      englishDictionary.providers.opensInNewTab.replace('{name}', 'Habanero'),
    )
    const [popup] = await Promise.all([
      page.waitForEvent('popup'),
      page.mouse.click(row.x + 6, row.y + row.height / 2),
    ])
    await expect.poll(() => stopped.length).toBeGreaterThan(0)
    await popup.close()

    await again.evaluate((element) => {
      element.scrollLeft = 0
    })
    await expectFades(again, { start: false, end: true })
    const x = row.x + row.width / 2
    const middle = row.y + row.height / 2
    await page.mouse.move(x, middle)
    await page.mouse.down()
    await page.mouse.move(x - 200, middle, { steps: 5 })
    /** A pointer that rests before the release ends the drag with no coast. */
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 150)))
    await page.mouse.up()
    expect(await scrollLeftOf(again)).toBe(200)
    await expectFades(again, { start: true, end: true })
  })

  test('keeps the fades right after the page renders again in the other language', async ({
    page,
  }) => {
    const language = (name: string) =>
      page
        .getByRole('navigation', { name })
        .getByRole('link', { name: name === 'Language' ? 'Suomi' : 'English' })
    const english = railOf(page, 'Providers')
    await english.evaluate((element) => {
      element.scrollLeft = 500
    })
    await expectFades(english, { start: true, end: true })

    await language('Language').click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kasinopelit')
    const finnish = railOf(page, 'Pelin\u00adtarjoajat')
    await expectFades(finnish, await edgesFromGeometryOf(finnish))

    await finnish.evaluate((element) => {
      element.scrollLeft = element.scrollWidth
    })
    await expectFades(finnish, { start: true, end: false })
    await language('Kieli').click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Casino Games')
    const again = railOf(page, 'Providers')
    await expectFades(again, await edgesFromGeometryOf(again))
  })

  test('leaves the first and the last tile still when focus reaches them at the limits', async ({
    page,
  }) => {
    const rail = railOf(page, 'Providers')
    const links = rail.getByRole('link')

    expect(await scrollEventsAfter(rail, () => links.first().focus())).toBe(0)
    expect(await scrollLeftOf(rail)).toBe(0)
    await expectFades(rail, { start: false, end: true })

    await rail.evaluate((element) => {
      element.scrollLeft = element.scrollWidth
    })
    const largest = await scrollLeftOf(rail)
    await expectFades(rail, { start: true, end: false })
    expect(await scrollEventsAfter(rail, () => links.last().focus())).toBe(0)
    expect(await scrollLeftOf(rail)).toBe(largest)
    await expectFades(rail, { start: true, end: false })
  })

  test('scrolls the page over the rail and changes a fade at once for less motion', async ({
    page,
  }) => {
    const rail = railOf(page, 'Providers')
    const fades = fadesOf(rail)
    const track = await boxOf(rail)
    const pageScroll = await page.evaluate(() => window.scrollY)

    await page.mouse.move(track.x + track.width / 2, track.y + track.height / 2)
    await page.mouse.wheel(0, -200)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(pageScroll)
    expect(await scrollLeftOf(rail)).toBe(0)

    await page.emulateMedia({ reducedMotion: 'reduce' })
    for (const fade of [fades.start, fades.end]) {
      await expect(fade).toHaveCSS('transition-duration', '0s')
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(fades.end).not.toHaveCSS('transition-duration', '0s')
  })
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

test.describe('Providers rail autoplay', { tag: [ownViewportTag] }, () => {
  const heading = 'Providers'

  /** Counts the animation frames that the page requests, from the first script on. */
  async function countFrames(page: Page) {
    await page.addInitScript(() => {
      const request = window.requestAnimationFrame.bind(window)
      Object.assign(window, { frameRequests: 0 })
      window.requestAnimationFrame = (callback) => {
        Object.assign(window, {
          frameRequests: (window as unknown as { frameRequests: number }).frameRequests + 1,
        })
        return request(callback)
      }
    })
  }

  function frameRequestsOf(page: Page): Promise<number> {
    return page.evaluate(() => (window as unknown as { frameRequests: number }).frameRequests)
  }

  async function openRail(page: Page) {
    await page.setViewportSize({ width: 1600, height: 900 })
    await page.goto(gamesPagePath)
    await waitForHydration(page)
    const rail = railOf(page, heading)
    await rail.scrollIntoViewIfNeeded()
    await page.mouse.move(0, 0)
    return rail
  }

  test('moves by itself for five seconds at most, then stays still with no frame work', async ({
    page,
  }) => {
    test.setTimeout(30_000)
    await countFrames(page)
    const rail = await openRail(page)

    await expect.poll(() => scrollLeftOf(rail), { timeout: 5000 }).toBeGreaterThan(5)
    const startedAt = Date.now()
    const restingAt = await expect
      .poll(
        async () => {
          const before = await scrollLeftOf(rail)
          await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 400)))
          return (await scrollLeftOf(rail)) === before
        },
        { timeout: 10_000, intervals: [0] },
      )
      .toBe(true)
      .then(() => Date.now())
    expect(restingAt - startedAt).toBeLessThan(7000)

    const stopped = await scrollLeftOf(rail)
    expect(stopped).toBeGreaterThan(40)
    expect(stopped).toBeLessThan(80)
    const requests = await frameRequestsOf(page)
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 2000)))
    expect(await scrollLeftOf(rail)).toBe(stopped)
    expect(await frameRequestsOf(page)).toBe(requests)
  })

  test('holds while a mouse is over the rail', async ({ page }) => {
    const rail = await openRail(page)
    await expect.poll(() => scrollLeftOf(rail), { timeout: 5000 }).toBeGreaterThan(5)

    const box = await boxOf(rail)
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    const held = await scrollLeftOf(rail)
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 1500)))
    expect(Math.abs((await scrollLeftOf(rail)) - held)).toBeLessThanOrEqual(1)
  })

  test('never moves with the reduced motion preference', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const rail = await openRail(page)
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 4000)))
    expect(await scrollLeftOf(rail)).toBe(0)
  })
})
