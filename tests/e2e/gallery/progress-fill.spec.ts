import { expect, test, type Locator, type Page } from '@playwright/test'

import { gallerySection, openGallery } from '../../helpers/gallery'
import { chromiumOnlyTag } from '../../helpers/tags'

type Rgb = readonly [number, number, number]

/**
 * The colour of one pixel of an element, read from a screenshot of it.
 */
async function readPixel(page: Page, element: Locator, x: number, y: number): Promise<Rgb> {
  const png = (await element.screenshot({ animations: 'disabled' })).toString('base64')
  return page.evaluate(
    async ({ png, x, y }) => {
      const image = new Image()
      image.src = `data:image/png;base64,${png}`
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = image.height
      const context = canvas.getContext('2d')
      if (!context) {
        throw new Error('No 2D canvas context to read a pixel')
      }
      context.drawImage(image, 0, 0)
      const [red = 0, green = 0, blue = 0] = context.getImageData(x, y, 1, 1).data
      return [red, green, blue] as const
    },
    { png, x, y },
  )
}

/**
 * Puts a box beside the bar, in the same parent, that paints the start colour
 * of the fill over the track colour, both from their tokens. Its pixels are
 * what the start of the fill must show.
 */
async function addFillStartSample(bar: Locator): Promise<void> {
  await bar.evaluate((element) => {
    const sample = document.createElement('div')
    sample.dataset.fillStartSample = ''
    sample.style.inlineSize = '20px'
    sample.style.blockSize = getComputedStyle(element).blockSize
    sample.style.background =
      'linear-gradient(var(--color-progress-fill-start), var(--color-progress-fill-start)), var(--color-progress-track)'
    element.after(sample)
  })
}

/**
 * The largest difference of one colour channel, from 0 to 255.
 */
function colourDistance(measured: Rgb, expected: Rgb): number {
  return Math.max(...measured.map((channel, index) => Math.abs(channel - (expected[index] ?? 0))))
}

test.describe('Gallery ProgressBar fill', () => {
  test('the track has the colour of its token, painted one time', async ({ page }) => {
    await openGallery(page)
    const bar = gallerySection(page, 'ProgressBar')
      .getByRole('progressbar', { name: 'Experience to level 1', exact: true })
      .first()
    await bar.evaluate((element) => {
      const sample = document.createElement('div')
      sample.dataset.trackSample = ''
      sample.style.inlineSize = '20px'
      sample.style.blockSize = getComputedStyle(element).blockSize
      sample.style.background = 'var(--color-progress-track)'
      element.after(sample)
    })

    const track = await readPixel(page, bar, 4, 2)
    const expected = await readPixel(page, page.locator('[data-track-sample]'), 1, 2)

    expect(colourDistance(track, expected)).toBeLessThanOrEqual(3)
  })

  test('the fill starts with the start colour of its token over the track', async ({ page }) => {
    await openGallery(page)
    const bar = gallerySection(page, 'ProgressBar')
      .getByRole('progressbar', { name: 'Experience to level 8', exact: true })
      .first()
    await addFillStartSample(bar)

    const fillStart = await readPixel(page, bar, 1, 2)
    const expected = await readPixel(page, page.locator('[data-fill-start-sample]'), 1, 2)

    expect(colourDistance(fillStart, expected)).toBeLessThanOrEqual(3)
  })

  /**
   * Playwright emulates forced colours in Chromium only.
   */
  test(
    'the fill stays visible with forced colours',
    { tag: [chromiumOnlyTag] },
    async ({ page }) => {
      await page.emulateMedia({ forcedColors: 'active' })
      await openGallery(page)
      const bar = gallerySection(page, 'ProgressBar')
        .getByRole('progressbar', { name: 'Experience to level 8', exact: true })
        .first()
      const width = (await bar.boundingBox())?.width ?? 0

      const filled = await readPixel(page, bar, 4, 2)
      const empty = await readPixel(page, bar, Math.floor(width) - 4, 2)

      expect(filled).not.toEqual(empty)
    },
  )
})
