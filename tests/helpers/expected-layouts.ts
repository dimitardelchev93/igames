import type { Page } from '@playwright/test'

import { galleryPath } from '../../src/config/routes'
import { readBreakpoints } from './breakpoints'
import { fillsUsableWidth } from './filter-presentation'
import { galleryFiltersButtonName, openGalleryDialog } from './gallery'
import { setWindowSize } from './layout'
import { gamesPagePath } from './routes'
import { sweepWindowHeight } from './widths'

/**
 * The layout a test expects at a fixed window size. The widths and the
 * expected values are written here by hand and never come from the
 * breakpoint list, so a wrong breakpoint cannot pass its own test.
 */
export type LayoutSample<T> = Readonly<{ width: number; height?: number; expected: T }>

export type LayoutExpectation = Readonly<{
  name: string
  /** `page` runs on the site, `gallery` on the component gallery server. */
  server: 'page' | 'gallery'
  path: string
  measure: (page: Page) => Promise<unknown>
  samples: readonly LayoutSample<unknown>[]
}>

/**
 * Types one line of the table: `measure` and each `expected` share a type.
 */
export function layoutExpectation<T>(
  expectation: Readonly<{
    name: string
    server: 'page' | 'gallery'
    path: string
    measure: (page: Page) => Promise<T>
    samples: readonly LayoutSample<T>[]
  }>,
): LayoutExpectation {
  return expectation
}

/**
 * Measures each sample of a loaded page. A test compares the two lists, so
 * the report shows every width that differs.
 */
export async function measureSamples(
  page: Page,
  { measure, samples }: LayoutExpectation,
): Promise<{ measured: unknown[]; expected: unknown[] }> {
  const measured: unknown[] = []
  for (const { width, height = sweepWindowHeight } of samples) {
    await setWindowSize(page, width, height)
    measured.push({ width, layout: await measure(page) })
  }
  return { measured, expected: samples.map(({ width, expected }) => ({ width, layout: expected })) }
}

/**
 * The left edge and the width of the content column: the first child of
 * main that is the content query container of the Sass list.
 */
export async function measureContentColumn(
  page: Page,
): Promise<{ left: number; width: number } | null> {
  return page.evaluate((name) => {
    const column = [...document.querySelectorAll('main > *')].find((element) => {
      const style = getComputedStyle(element)
      const isSizeContainer =
        style.containerType === 'inline-size' || style.containerType === 'size'
      return isSizeContainer && style.containerName.split(' ').includes(name)
    })
    const rect = column?.getBoundingClientRect()
    return rect ? { left: rect.left, width: rect.width } : null
  }, readBreakpoints().contentContainer)
}

/**
 * Which page gradient the page frame shows: the phone gradient, the desktop
 * gradient, or another background. The two gradients are built from their
 * colour tokens in the page and compared with the frame's background.
 */
export async function measurePageGradient(page: Page): Promise<'phone' | 'desktop' | 'other'> {
  return page.evaluate(() => {
    const frame = document.querySelector('main')?.parentElement
    if (!frame) {
      return 'other'
    }
    const gradientOf = (top: string, bottom: string) => {
      const sample = document.createElement('div')
      sample.style.backgroundImage = `linear-gradient(to bottom, var(${top}), var(${bottom}))`
      frame.append(sample)
      const image = getComputedStyle(sample).backgroundImage
      sample.remove()
      return image
    }
    const shown = getComputedStyle(frame).backgroundImage
    if (shown === gradientOf('--surface-page-phone-top', '--surface-page-phone-bottom')) {
      return 'phone'
    }
    return shown === gradientOf('--surface-page-top', '--surface-page-bottom') ? 'desktop' : 'other'
  })
}

/**
 * Opens the filter dialog of the gallery's Dialog section and reports
 * whether it fills the window (screen) or is a side drawer, then closes it.
 */
export async function measureFilterDialogPlacement(page: Page): Promise<'screen' | 'drawer'> {
  const dialog = await openGalleryDialog(page, galleryFiltersButtonName, 'Filters')
  const fillsWindow = await fillsUsableWidth(page, dialog)
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  return fillsWindow ? 'screen' : 'drawer'
}

/**
 * The width of the first promotion panel and where its art is: in a band at
 * the top of a narrow panel, or behind the text of the reference panel.
 */
export async function measurePromotionPanel(
  page: Page,
): Promise<{ width: number; art: 'band' | 'behind' }> {
  const panel = page.locator('[data-layout-slot="promotions"] li > *').first()
  return panel.evaluate((element) => ({
    width: Math.round(element.getBoundingClientRect().width),
    art:
      getComputedStyle(element.querySelector('img') ?? element).position === 'absolute'
        ? 'behind'
        : 'band',
  }))
}

/**
 * The left edge and the width of the first article card.
 */
export async function measureArticleCard(page: Page): Promise<{ left: number; width: number }> {
  return page
    .locator('[data-layout-slot="article"] article')
    .first()
    .evaluate((element) => {
      const { left, width } = element.getBoundingClientRect()
      return { left: Math.round(left), width: Math.round(width) }
    })
}

/**
 * The expected layouts of the site. A section task adds its lines here,
 * for example the catalogue: two columns at 280, 402 and 480 px, three at
 * 550 px, four at 600, 768 and 820 px, five at 1024, 1180 and 1600 px.
 */
export const expectedLayouts: readonly LayoutExpectation[] = [
  layoutExpectation({
    name: 'content column: 16 px gutter on a phone, 1280 px centred from 1600 px',
    server: 'page',
    path: gamesPagePath,
    measure: measureContentColumn,
    samples: [
      { width: 402, expected: { left: 16, width: 370 } },
      { width: 1600, expected: { left: 160, width: 1280 } },
      { width: 1920, expected: { left: 320, width: 1280 } },
      { width: 3840, expected: { left: 1280, width: 1280 } },
    ],
  }),
  layoutExpectation({
    name: 'page gradient: phone up to a tablet, desktop from a small laptop',
    server: 'page',
    path: gamesPagePath,
    measure: measurePageGradient,
    samples: [
      { width: 402, expected: 'phone' },
      { width: 1024, expected: 'phone' },
      { width: 1180, expected: 'desktop' },
      { width: 1600, expected: 'desktop' },
    ],
  }),
  layoutExpectation({
    name: 'filter dialog: fills a phone window, a side drawer on a tablet',
    server: 'gallery',
    path: galleryPath,
    measure: measureFilterDialogPlacement,
    samples: [
      { width: 402, height: 874, expected: 'screen' },
      { width: 480, height: 874, expected: 'screen' },
      { width: 768, height: 1024, expected: 'drawer' },
      { width: 1024, height: 768, expected: 'drawer' },
    ],
  }),
  layoutExpectation({
    name: 'promotion panel: art in a band below 480 px, the 480 px reference panel above',
    server: 'page',
    path: gamesPagePath,
    measure: measurePromotionPanel,
    samples: [
      { width: 280, expected: { width: 232, art: 'band' } },
      { width: 402, expected: { width: 346, art: 'band' } },
      { width: 768, expected: { width: 480, art: 'behind' } },
      { width: 1600, expected: { width: 480, art: 'behind' } },
      { width: 3840, expected: { width: 480, art: 'behind' } },
    ],
  }),
  layoutExpectation({
    name: 'article card: as wide as the content column',
    server: 'page',
    path: gamesPagePath,
    measure: measureArticleCard,
    samples: [
      { width: 280, expected: { left: 12, width: 256 } },
      { width: 402, expected: { left: 16, width: 370 } },
      { width: 1600, expected: { left: 160, width: 1280 } },
      { width: 3840, expected: { left: 1280, width: 1280 } },
    ],
  }),
]
