import { expect, test } from '@playwright/test'

import { siteFontFiles } from '../../src/fonts/siteFonts'
import { setWindowWidth } from '../helpers/layout'
import {
  emulateSlowConnection,
  measureLayoutShift,
  readBoxAtCutAndAtEnd,
  type Box,
  type HtmlCut,
} from '../helpers/layout-shift'
import { allSiteRoutes, gamesPagePath } from '../helpers/routes'
import { chromiumOnlyTag, ownViewportTag } from '../helpers/tags'

const zoomFactors = [1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4] as const

/**
 * One English route of each page type: the home page, the Games page, the
 * first simple page and the not-found page. The other routes repeat one of
 * these templates.
 */
const pageTypeRoutes = allSiteRoutes.filter(
  ({ language, repeatsTemplate }) => language === 'en' && !repeatsTemplate,
)

/** The phone and desktop windows, and a tall desktop window. */
const footerWindows = [
  { width: 402, height: 900 },
  { width: 1600, height: 900 },
  { width: 1600, height: 2000 },
] as const

test.describe('Layout stability', { tag: [chromiumOnlyTag, ownViewportTag] }, () => {
  for (const width of [402, 1600]) {
    test(`shifts no layout from load to idle at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })

      const layoutShift = await measureLayoutShift(page, gamesPagePath)

      expect(layoutShift.entries).toEqual([])
      expect(layoutShift.total).toBe(0)
    })
  }

  /**
   * On a slow connection the first paint comes before the fonts and before
   * the end of the HTML. Nothing painted may move after it.
   */
  for (const { name, path } of pageTypeRoutes) {
    for (const width of [402, 1600]) {
      test(`shifts no layout on a slow connection at ${width} px: ${name}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 })
        await emulateSlowConnection(page)

        const layoutShift = await measureLayoutShift(page, path)

        expect(layoutShift.entries).toEqual([])
        expect(layoutShift.total).toBe(0)
      })
    }
  }

  /**
   * The browser can paint before the rest of the HTML is parsed. An element
   * on screen at that moment keeps its box when the later elements arrive:
   * the first dot of a rail before the other dots, the Filters button before
   * the sort field, the label of the sort field before its select, the
   * primary navigation and the first controls before the
   * account button, the level link before the reward box and before its
   * text, and the reward label before the reward value.
   */
  const finnishGamesPagePath = `/fi${gamesPagePath}`
  const htmlCuts: readonly {
    name: string
    path: string
    width: number
    cut: HtmlCut
    sides?: readonly (keyof Box)[]
  }[] = [
    {
      name: 'the first dot of the promotion rail',
      path: gamesPagePath,
      width: 402,
      cut: {
        after: 'aria-label="Promotion slides"',
        endTag: '</button>',
        painted: '[role="group"][aria-label="Promotion slides"] button',
      },
    },
    {
      name: 'the Filters button',
      path: gamesPagePath,
      width: 402,
      cut: {
        after: 'data-filter-control="filters-button"',
        endTag: '</button>',
        painted: '[data-filter-control="filters-button"]',
      },
    },
    {
      name: 'the label of the sort field',
      path: gamesPagePath,
      width: 402,
      cut: {
        after: 'data-filter-control="filters-button"',
        endTag: '</label>',
        painted: '[data-filter-control="filters-button"] + div > label',
      },
      sides: ['x', 'y'] as const,
    },
    ...[
      { path: gamesPagePath, deposit: '/deposit', level: 'Rewards, level', reward: 'Next' },
      {
        path: finnishGamesPagePath,
        deposit: '/fi/deposit',
        level: 'Palkinnot, taso',
        reward: 'Seuraava',
      },
    ].flatMap(({ path, deposit, level, reward }) => [
      {
        name: `the primary navigation on ${path}`,
        path,
        width: 1600,
        cut: { after: '<nav', endTag: '</nav>', painted: 'header nav' },
      },
      {
        name: `the first header control on ${path}`,
        path,
        width: 1600,
        cut: { after: `href="${deposit}"`, endTag: '</a>', painted: 'header nav + div button' },
      },
      ...[402, 1600].flatMap((width) => [
        {
          name: `the level link at ${width} px on ${path}`,
          path,
          width,
          cut: {
            after: `aria-label="${level}`,
            endTag: '</a>',
            painted: `a[aria-label^="${level}"]`,
          },
        },
        {
          name: `the level link beside a reward box without text at ${width} px on ${path}`,
          path,
          width,
          cut: {
            after: [`aria-label="${level}`, '</a>'],
            endTag: '</span></span>',
            painted: `a[aria-label^="${level}"]`,
          },
        },
        {
          name: `the reward label at ${width} px on ${path}`,
          path,
          width,
          cut: {
            after: `>${reward}<`,
            endTag: '</span>',
            painted: `a[aria-label^="${level}"] + p > :last-child > :first-child`,
          },
          sides: ['x', 'y'] as const,
        },
      ]),
    ]),
  ]

  /**
   * Each side of a box is compared within half a pixel. The reward label
   * and the sort label take the size of their grid area until the next line
   * arrives, so only their place counts.
   */
  const boxSides = ['x', 'y', 'width', 'height'] as const

  for (const { name, path, width, cut, sides = boxSides } of htmlCuts) {
    test(`keeps ${name} in place when the rest of the HTML arrives`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })

      const { atCut, atEnd } = await readBoxAtCutAndAtEnd(page, path, cut)

      for (const side of sides) {
        expect(atCut[side], side).toBeCloseTo(atEnd[side], 0)
      }
    })
  }

  /**
   * Each text width of the first-paint reservations in `src/sass/_tokens.scss`
   * is measured. When a text changes, its reservation no longer equals the
   * box that it reserves, and a part moves again after the first paint. The
   * check takes away the later part, as before it is parsed, and compares
   * the reserved box with the final one.
   */
  const reservedParts: readonly ReservedParts[] = [
    { width: 402, filterToolbar: true, fullHeader: false },
    { width: 1600, filterToolbar: false, fullHeader: true },
  ]

  for (const path of [gamesPagePath, finnishGamesPagePath]) {
    test(`keeps each first-paint reservation equal to the box it reserves on ${path}`, async ({
      page,
    }) => {
      const differences: string[] = []
      for (const parts of reservedParts) {
        const { width } = parts
        await page.setViewportSize({ width, height: 900 })
        await page.goto(path)
        await page.evaluate(() => document.fonts.ready)
        const found = await page.evaluate(readReservationDifferences, parts)
        differences.push(...found.map((difference) => `${width} px: ${difference}`))
      }

      expect(differences).toEqual([])
    })
  }

  /**
   * A font with the display value `optional` is used only when it is ready at
   * the first paint, so it never moves text later. The fallback faces of
   * `src/sass/_fonts.scss` use local fonts and keep the default value.
   */
  test('loads each web font with the display value optional', async ({ page }) => {
    await page.goto(gamesPagePath)
    const faces = await page.evaluate(async () => {
      await document.fonts.ready
      return [...document.fonts]
        .filter((face) => !face.family.endsWith(' Fallback'))
        .map((face) => `${face.family} ${face.weight}: ${face.display}`)
    })

    expect(faces.length).toBeGreaterThan(0)
    expect(faces.filter((face) => !face.endsWith(': optional'))).toEqual([])
  })

  /**
   * The head of the server HTML of each page type, the not-found document
   * too, preloads each font file, so the fonts load before any script runs.
   * Each file name holds its content hash, and the browser keeps the file
   * without asking the server again. A pull request check runs this test on
   * the packaged release server, so it also proves that the release bundle
   * holds the files and the cache rule. A licence text keeps the default.
   */
  test('preloads each web font on each page type and caches it for good', async ({ request }) => {
    const preloadsByPage: Record<string, string[]> = {}
    for (const { name, path } of pageTypeRoutes) {
      const html = await (await request.get(path)).text()
      const head = html.slice(0, html.indexOf('</head>'))
      const fontLinks = [...head.matchAll(/<link\b[^>]*\bas="font"[^>]*>/g)].map(
        ([link]) => /\bhref="([^"]+)"/.exec(link)?.[1] ?? '',
      )
      preloadsByPage[name] = [...new Set(fontLinks)].sort()
    }
    const fontResponses = await Promise.all(
      siteFontFiles.map(async (file) => {
        const response = await request.get(file)
        return `${response.status()} ${response.headers()['content-type']}; ${response.headers()['cache-control']}`
      }),
    )
    const licence = await request.get('/fonts/licenses/inter-OFL.txt')

    expect(preloadsByPage).toEqual(
      Object.fromEntries(
        pageTypeRoutes.map(({ name }) => [name, [...siteFontFiles].sort()] as const),
      ),
    )
    expect(new Set(fontResponses)).toEqual(
      new Set(['200 font/woff2; public, max-age=31536000, immutable']),
    )
    expect(licence.status()).toBe(200)
    expect(licence.headers()['cache-control']).toBe('public, max-age=0')
  })

  /**
   * Main fills at least one window height, so the footer cannot start in the
   * first screen, where its size or its late HTML would move what is painted.
   */
  for (const { width, height } of footerWindows) {
    test(`starts the footer below the first screen at ${width} by ${height} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height })
      const footerTops: { name: string; top: number }[] = []

      for (const { name, path } of pageTypeRoutes) {
        await page.goto(path)
        const top = await page
          .getByRole('contentinfo')
          .evaluate((footer) => footer.getBoundingClientRect().top + window.scrollY)
        footerTops.push({ name, top })
      }

      expect(
        footerTops.filter(({ top }) => top < height),
        'footer tops in the first screen',
      ).toEqual([])
    })
  }

  /**
   * Browser zoom at factor z shows a window of width / z CSS px, and each CSS
   * px covers z device px. The heading must grow on screen at each step.
   */
  for (const width of [1920, 2560]) {
    test(`enlarges the heading at each zoom step at ${width} px`, async ({ page }) => {
      await page.goto(gamesPagePath)
      const heading = page.getByRole('heading', { level: 1 })
      const screenSizes: number[] = []

      for (const zoom of zoomFactors) {
        await setWindowWidth(page, Math.round(width / zoom))
        const cssSize = await heading.evaluate((element) =>
          Number.parseFloat(getComputedStyle(element).fontSize),
        )
        screenSizes.push(Math.round(cssSize * zoom * 100) / 100)
      }

      const steps = screenSizes.slice(1).map((size, index) => size - (screenSizes[index] ?? 0))
      expect(
        steps.every((step) => step > 0),
        `heading sizes on screen: ${screenSizes.join(', ')}`,
      ).toBe(true)
      expect(screenSizes.at(-1)).toBeGreaterThanOrEqual(2 * (screenSizes[0] ?? 0))
    })
  }
})

/** The parts that show at a window width: the filter toolbar and the full header row. */
type ReservedParts = Readonly<{ width: number; filterToolbar: boolean; fullHeader: boolean }>

/**
 * Runs in the page. Each entry names a reserved box that differs by more
 * than half a pixel from the box that it reserves. The later part is taken
 * away and put back, so the page is the same afterwards.
 */
function readReservationDifferences({ filterToolbar, fullHeader }: ReservedParts): string[] {
  const differences: string[] = []
  const compare = (name: string, reserved: number, final: number) => {
    if (Math.abs(reserved - final) > 0.5) {
      differences.push(`${name}: reserved ${reserved.toFixed(2)}, final ${final.toFixed(2)}`)
    }
  }
  const box = (element: Element) => element.getBoundingClientRect()
  const withoutChildren = (parent: Element, children: readonly Element[], read: () => void) => {
    const kept = [...parent.childNodes]
    for (const child of children) {
      child.remove()
    }
    read()
    parent.replaceChildren(...kept)
  }

  const select = document.querySelector('select[data-filter-control="sort"]:not(aside *)')
  const sortField = select?.parentElement?.parentElement
  if (!select || !sortField) {
    differences.push('no sort field')
  } else if (filterToolbar) {
    sortField.style.minInlineSize = '0'
    const contentWidth = box(sortField).width
    sortField.style.minInlineSize = ''
    withoutChildren(select, [...select.children], () =>
      compare('sort field width', box(sortField).width, contentWidth),
    )
  }

  const levelLink = document.querySelector('header a:has(progress)')
  const levelRow = levelLink?.parentElement
  const reward = levelRow?.lastElementChild
  const rewardText = reward?.lastElementChild
  const rewardLabel = rewardText?.firstElementChild
  const rewardValue = rewardText?.lastElementChild
  if (!levelLink || !levelRow || !reward || !rewardText || !rewardLabel || !rewardValue) {
    differences.push('no level row')
  } else {
    const linkWidth = box(levelLink).width
    const rowHeight = box(levelRow).height
    withoutChildren(levelRow, [reward], () => {
      compare('level link width', box(levelLink).width, linkWidth)
      compare('level row height', box(levelRow).height, rowHeight)
    })
    const labelTop = box(rewardLabel).top
    withoutChildren(rewardText, [rewardValue], () =>
      compare('reward label top', box(rewardLabel).top, labelTop),
    )
  }

  const navigation = document.querySelector('header nav')
  const wordmark = navigation?.previousElementSibling
  const controls = navigation?.nextElementSibling
  const accountButton = controls?.querySelector('[data-account-trigger]')
  if (!navigation || !wordmark || !controls || !accountButton?.parentElement) {
    differences.push('no navigation row')
  } else if (fullHeader) {
    const wordmarkSpace = box(navigation).left - box(wordmark).right
    compare('space after the navigation', box(controls).left - box(navigation).right, wordmarkSpace)
    const controlsStart = box(controls).left
    withoutChildren(accountButton.parentElement, [accountButton], () =>
      compare('controls start', box(controls).left, controlsStart),
    )
  }
  return differences
}
