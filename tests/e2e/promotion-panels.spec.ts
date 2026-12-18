import { expect, test, type Locator, type Page } from '@playwright/test'

import { englishDictionary } from '../../src/i18n/dictionaries/en'
import { finnishDictionary } from '../../src/i18n/dictionaries/fi'
import { waitForHydration } from '../helpers/hydration'
import { gamesPagePath } from '../helpers/routes'
import { chromiumOnlyTag, ownViewportTag } from '../helpers/tags'

const pages = [
  {
    language: 'en',
    path: gamesPagePath,
    text: englishDictionary.promotions,
    spotlight: 'Game spotlight 3 Rich Oinks.',
    details: '/promotions/push-pots',
  },
  {
    language: 'fi',
    path: `/fi${gamesPagePath}`,
    text: finnishDictionary.promotions,
    spotlight: 'Peliesittely 3 Rich Oinks.',
    details: '/fi/promotions/push-pots',
  },
] as const

/** The panel line at the reference scale, 1 px × 1.235. */
const panelBorder = 1.235

function railOf(page: Page, text: (typeof pages)[number]['text']): Locator {
  return page
    .getByRole('region', { name: text.regionLabel })
    .getByRole('list', { name: text.listLabel })
}

type PanelBoxes = Readonly<{
  panel: DOMRect
  art: DOMRect
  heading: DOMRect
  title: DOMRect
}>

async function readPanelBoxes(item: Locator): Promise<PanelBoxes> {
  return item.evaluate((element) => {
    const boxOf = (target: Element | null | undefined) => {
      if (!target) throw new Error('A part of the panel is missing')
      return target.getBoundingClientRect().toJSON() as DOMRect
    }
    const title = element.querySelector('p[data-size]')
    return {
      panel: boxOf(element.querySelector('[data-kind]')),
      art: boxOf(element.querySelector('[data-kind] img')),
      heading: boxOf(title?.parentElement),
      title: boxOf(title),
    }
  })
}

async function centreOf(target: Locator): Promise<{ x: number; y: number }> {
  const box = await target.boundingBox()
  if (!box) throw new Error('The spotlight panel has no box')
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

/**
 * Marks the document, so a check after a gesture sees whether the browser
 * left it: a navigation starts a new document with no mark.
 */
async function markDocument(page: Page) {
  await page.evaluate(() => Object.assign(window, { promotionGestureProbe: true }))
}

async function isSameDocument(page: Page): Promise<boolean> {
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  )
  return page.evaluate(() => 'promotionGestureProbe' in window)
}

for (const { language, path, text, spotlight, details } of pages) {
  test.describe(`Promotion panels in ${language}`, { tag: [ownViewportTag] }, () => {
    for (const width of [280, 320, 375, 402]) {
      test(`show the art at the full panel height and keep the text inside at ${width} px`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.goto(path)
        const items = railOf(page, text).getByRole('listitem')
        await expect(items).toHaveCount(4)

        for (const item of await items.all()) {
          const { panel, art, heading, title } = await readPanelBoxes(item)
          expect(panel.width).toBeLessThan(480)
          expect(art.height).toBeCloseTo(panel.height - 2 * panelBorder, 0)
          expect(art.y).toBeCloseTo(panel.y + panelBorder, 0)
          expect(heading.x).toBeGreaterThanOrEqual(panel.x)
          expect(title.x + title.width).toBeLessThanOrEqual(
            panel.x + panel.width - panelBorder + 0.5,
          )
          expect(heading.y + heading.height).toBeLessThanOrEqual(panel.y + panel.height + 0.5)
        }
      })
    }

    /**
     * The window width of the change depends on the scrollbar of the
     * browser, so the test reads the panel width on each side of it.
     */
    test('change to the reference panel at a panel width of 480 px', async ({ page }) => {
      const first = railOf(page, text).getByRole('listitem').first()
      const headingBackground = () =>
        first.locator('p[data-size]').evaluate((title) => {
          const heading = title.parentElement
          return heading ? getComputedStyle(heading).backgroundImage : ''
        })

      await page.setViewportSize({ width: 520, height: 900 })
      await page.goto(path)
      const narrow = await readPanelBoxes(first)
      expect(narrow.panel.width).toBeLessThan(480)
      expect(narrow.art.width).toBeCloseTo(narrow.panel.width - 2 * panelBorder, 0)
      expect(await headingBackground()).toContain('linear-gradient')

      await page.setViewportSize({ width: 600, height: 900 })
      const full = await readPanelBoxes(first)
      expect(full.panel.width).toBeCloseTo(480, 0)
      expect(full.panel.height).toBeCloseTo(185.29, 0)
      expect(await headingBackground()).toBe('none')
    })

    test('make the spotlight one link that opens its page by click and by Enter', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 402, height: 900 })
      await page.goto(path)
      await waitForHydration(page)
      const link = railOf(page, text).getByRole('link', { name: spotlight, exact: true })

      await expect(link).toHaveAttribute('href', details)
      await link.focus()
      await expect(link).toHaveCSS('outline-style', 'solid')
      await expect(link).toHaveCSS('outline-width', '2px')
      await page.keyboard.press('Enter')
      await expect(page).toHaveURL(new RegExp(`${details}$`))

      await page.goBack()
      await railOf(page, text).getByRole('link', { name: spotlight, exact: true }).click()
      await expect(page).toHaveURL(new RegExp(`${details}$`))
    })
  })
}

/**
 * The lowest contrast of white text on the pixels of one box of the page:
 * the luminance of the brightest pixel against white.
 */
async function readLowestWhiteContrast(page: Page, box: DOMRect): Promise<number> {
  const picture = await page.screenshot({ clip: box })
  return page.evaluate(async (data) => {
    const bitmap = await createImageBitmap(
      await (await fetch(`data:image/png;base64,${data}`)).blob(),
    )
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
    const context = canvas.getContext('2d')
    if (!context) throw new Error('No 2D canvas')
    context.drawImage(bitmap, 0, 0)
    const pixels = context.getImageData(0, 0, bitmap.width, bitmap.height).data
    const linear = (value: number) => {
      const channel = value / 255
      return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    }
    let brightest = 0
    for (let index = 0; index < pixels.length; index += 4) {
      const luminance =
        0.2126 * linear(pixels[index] ?? 0) +
        0.7152 * linear(pixels[index + 1] ?? 0) +
        0.0722 * linear(pixels[index + 2] ?? 0)
      brightest = Math.max(brightest, luminance)
    }
    return 1.05 / (brightest + 0.05)
  }, picture.toString('base64'))
}

/**
 * A long narrow title can reach the end of its ink block. The ink must stay
 * solid under its letters there, so the test reads the line of each title
 * that reaches furthest to the end, with the letters hidden.
 */
test.describe('Narrow promotion titles', { tag: [chromiumOnlyTag, ownViewportTag] }, () => {
  for (const { language, path, text } of pages) {
    for (const width of [280, 320]) {
      test(`stand on solid ink in ${language} at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.goto(path)
        const items = railOf(page, text).getByRole('listitem')
        await expect(items).toHaveCount(4)

        for (const item of await items.all()) {
          await item.scrollIntoViewIfNeeded()
          await item.evaluate((element) =>
            Promise.all([...element.querySelectorAll('img')].map((image) => image.decode())),
          )
          const lineEnd = await item.locator('p[data-size]').evaluate((title) => {
            const range = document.createRange()
            range.selectNodeContents(title)
            const lines = [...range.getClientRects()]
            const widest = lines.reduce((end, line) => (line.right > end.right ? line : end))
            for (const part of [title, ...title.querySelectorAll('*')]) {
              if (part instanceof HTMLElement) part.style.color = 'transparent'
            }
            return widest.toJSON() as DOMRect
          })

          expect(await readLowestWhiteContrast(page, lineEnd)).toBeGreaterThanOrEqual(4.5)
        }
      })
    }
  }
})

test.describe('Spotlight panel gestures', { tag: [chromiumOnlyTag, ownViewportTag] }, () => {
  const { regionLabel, listLabel } = englishDictionary.promotions

  test('a mouse drag over the spotlight does not open its page', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 })
    await page.goto(gamesPagePath)
    await waitForHydration(page)
    const link = page
      .getByRole('region', { name: regionLabel })
      .getByRole('list', { name: listLabel })
      .getByRole('link', { name: 'Game spotlight 3 Rich Oinks.', exact: true })
    await link.scrollIntoViewIfNeeded()
    const centre = await centreOf(link)
    await markDocument(page)

    await page.mouse.move(centre.x, centre.y)
    await page.mouse.down()
    await page.mouse.move(centre.x - 160, centre.y, { steps: 8 })
    await page.mouse.up()

    expect(await isSameDocument(page)).toBe(true)
    await expect(page).toHaveURL(new RegExp(`${gamesPagePath}$`))
  })

  test.describe('on a touch screen', () => {
    test.use({ viewport: { width: 402, height: 874 }, hasTouch: true, isMobile: true })

    test('a swipe over the spotlight scrolls the rail and a tap opens the page', async ({
      page,
    }) => {
      await page.goto(gamesPagePath)
      await waitForHydration(page)
      const rail = page
        .getByRole('region', { name: regionLabel })
        .getByRole('list', { name: listLabel })
      const link = rail.getByRole('link', { name: 'Game spotlight 3 Rich Oinks.', exact: true })
      await link.scrollIntoViewIfNeeded()
      const centre = await centreOf(link)
      const before = await rail.evaluate((element) => element.scrollLeft)
      await markDocument(page)

      const client = await page.context().newCDPSession(page)
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [centre],
      })
      for (const step of [1, 2, 3, 4, 5, 6, 7, 8]) {
        await client.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x: centre.x + step * 20, y: centre.y }],
        })
      }
      await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })

      await expect.poll(() => rail.evaluate((element) => element.scrollLeft)).not.toBe(before)
      expect(await isSameDocument(page)).toBe(true)
      await expect(page).toHaveURL(new RegExp(`${gamesPagePath}$`))

      await link.scrollIntoViewIfNeeded()
      await link.tap()
      await expect(page).toHaveURL(/\/promotions\/push-pots$/)
    })
  })
})
