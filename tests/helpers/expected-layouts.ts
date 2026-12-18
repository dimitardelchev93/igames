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

export type HeaderLayout = Readonly<{
  /** The height of the navigation row. */
  row: number
  /** The top and the height of the level strip, or null on a page without it. */
  strip: readonly [number, number] | null
  /** The row starts and ends at the edges of the content column. */
  alignsWithColumn: boolean
  /** The names of the controls that show in the header, in order. */
  controls: readonly string[]
}>

/**
 * The navigation row and the level strip of the header: their sizes to
 * 0.1 px, and the names of the controls that are in the layout. A name is
 * the label or the text that a screen reader reads, without the hidden parts.
 */
export async function measureHeaderLayout(page: Page): Promise<HeaderLayout> {
  const column = await measureContentColumn(page)
  return page.evaluate((column) => {
    const round = (value: number) => Math.round(value * 10) / 10
    const readName = (control: Element): string => {
      const label = control.getAttribute('aria-label')
      if (label) {
        return label
      }
      const image = control.querySelector('img[alt]:not([alt=""])')
      if (image) {
        return image.getAttribute('alt') ?? ''
      }
      const walker = document.createTreeWalker(control, NodeFilter.SHOW_TEXT)
      const parts: string[] = []
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.parentElement?.closest('[aria-hidden="true"]')) {
          parts.push(node.textContent ?? '')
        }
      }
      return parts.join('').trim()
    }
    const header = document.querySelector('header')
    const [row, band] = header ? [...header.children] : []
    if (!header || !row) {
      throw new Error('No header row on the page')
    }
    const rowBox = row.getBoundingClientRect()
    const bandBox = band && band.getClientRects().length > 0 ? band.getBoundingClientRect() : null
    const innerElement = row.firstElementChild
    const innerBox = innerElement?.getBoundingClientRect()
    const innerStyle = innerElement ? getComputedStyle(innerElement) : null
    const inner =
      innerBox && innerStyle
        ? {
            left: innerBox.left + Number.parseFloat(innerStyle.paddingLeft),
            right: innerBox.right - Number.parseFloat(innerStyle.paddingRight),
          }
        : undefined
    const controls = [...header.querySelectorAll('a[href], button')]
      .filter(
        (control) =>
          control.getClientRects().length > 0 &&
          control.closest('[popover], dialog, [inert], [aria-hidden="true"]') === null,
      )
      .map(readName)
    return {
      row: round(rowBox.height),
      strip: bandBox ? [round(bandBox.top), round(bandBox.height)] : null,
      alignsWithColumn:
        inner !== undefined &&
        column !== null &&
        Math.abs(inner.left - column.left) < 0.5 &&
        Math.abs(inner.right - (column.left + column.width)) < 0.5,
      controls,
    }
  }, column)
}

/**
 * The header of the page server, where accounts are off: no account control
 * and no level strip. The place of Log in and Create account stays empty.
 */
const phoneHeader: HeaderLayout = {
  row: 92,
  strip: null,
  alignsWithColumn: true,
  controls: ['Test, home page', 'Menu'],
}

const compactHeader: HeaderLayout = {
  ...phoneHeader,
  controls: ['Test, home page', 'Deposit', 'Menu'],
}

const fullHeader: HeaderLayout = {
  row: 76,
  strip: null,
  alignsWithColumn: true,
  controls: [
    'Test, home page',
    'Casino',
    'Sports',
    'Live casino',
    'Rewards',
    'Wheel',
    'Rewards',
    'Info centre',
    'Deposit',
  ],
}

/**
 * The width of the first promotion panel, whether its art fills the panel
 * height, and whether its text stands on the ink block of a narrow panel
 * or on the art of the reference panel.
 */
export async function measurePromotionPanel(page: Page): Promise<{
  width: number
  art: 'full-height' | 'band'
  text: 'ink-block' | 'reference'
}> {
  const panel = page.locator('[data-layout-slot="promotions"] li > *').first()
  return panel.evaluate((element) => {
    const panelBox = element.getBoundingClientRect()
    const artBox = (element.querySelector('img') ?? element).getBoundingClientRect()
    const heading = element.querySelector('p[data-size]')?.parentElement ?? element
    return {
      width: Math.round(panelBox.width),
      art: Math.abs(artBox.height - element.clientHeight) < 1 ? 'full-height' : 'band',
      text: getComputedStyle(heading).backgroundImage === 'none' ? 'reference' : 'ink-block',
    }
  })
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
 * The left edge, the top and the width of the page texture, from the top
 * left corner of the page.
 */
export async function measurePageTexture(
  page: Page,
): Promise<{ left: number; top: number; width: number }> {
  return page.locator('main [data-decoration] img[src*="page-texture"]').evaluate((element) => {
    const { left, top, width } = element.getBoundingClientRect()
    return {
      left: Math.round(left),
      top: Math.round(top + window.scrollY),
      width: Math.round(width),
    }
  })
}

/**
 * The expected layouts of the site. A section task adds its lines here,
 * for example the catalogue: two columns at 280, 402 and 480 px, three at
 * 550 px, four at 600, 768 and 820 px, five at 1024, 1180 and 1600 px.
 */
export const expectedLayouts: readonly LayoutExpectation[] = [
  layoutExpectation({
    name: 'header: phone row below 600 px, Deposit from 600 px, full row from 1100 px; no account part with accounts off',
    server: 'page',
    path: gamesPagePath,
    measure: measureHeaderLayout,
    samples: [
      { width: 280, expected: phoneHeader },
      { width: 402, expected: phoneHeader },
      { width: 599, expected: phoneHeader },
      { width: 600, expected: compactHeader },
      { width: 820, expected: compactHeader },
      { width: 1099, expected: compactHeader },
      { width: 1100, expected: fullHeader },
      { width: 1600, expected: fullHeader },
      { width: 2560, expected: fullHeader },
      { width: 3840, expected: fullHeader },
    ],
  }),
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
    name: 'promotion panel: full-height art, an ink block below 480 px, the 480 px reference panel above',
    server: 'page',
    path: gamesPagePath,
    measure: measurePromotionPanel,
    samples: [
      { width: 280, expected: { width: 232, art: 'full-height', text: 'ink-block' } },
      { width: 402, expected: { width: 346, art: 'full-height', text: 'ink-block' } },
      { width: 768, expected: { width: 480, art: 'full-height', text: 'reference' } },
      { width: 1600, expected: { width: 480, art: 'full-height', text: 'reference' } },
      { width: 3840, expected: { width: 480, art: 'full-height', text: 'reference' } },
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
  layoutExpectation({
    name: 'page texture: 621.75 px from the content column and 457.68 px from the page top from 1600 px',
    server: 'page',
    path: gamesPagePath,
    measure: measurePageTexture,
    samples: [
      { width: 1600, expected: { left: 782, top: 458, width: 2134 } },
      { width: 1920, expected: { left: 942, top: 458, width: 2134 } },
      { width: 3840, expected: { left: 1902, top: 458, width: 2134 } },
    ],
  }),
]
