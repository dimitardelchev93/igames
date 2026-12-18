import type { BrowserType, LaunchOptions, Page } from '@playwright/test'

/**
 * classic: a scrollbar that takes window width, as on Windows and on Linux
 * desktops. overlay: a scrollbar that takes none, as on phones and macOS.
 */
export type ScrollbarKind = 'classic' | 'overlay'

export const scrollbarKinds: readonly ScrollbarKind[] = ['classic', 'overlay']

/**
 * How the test engines show a scrollbar, found on 18 December 2026:
 * Playwright starts Chromium with --hide-scrollbars, so its scrollbar takes
 * no width; without that flag it is a classic 15 px scrollbar. Playwright's
 * Firefox takes no width with each scrollbar preference tried, so it cannot
 * show a classic scrollbar. WebKit is measured in the pull request check.
 */
export const chromiumClassicScrollbarOptions: LaunchOptions = {
  ignoreDefaultArgs: ['--hide-scrollbars'],
}

function launchOptionsFor(browserName: string, kind: ScrollbarKind): LaunchOptions {
  return browserName === 'chromium' && kind === 'classic' ? chromiumClassicScrollbarOptions : {}
}

export type ScrollbarCheck<T> = Readonly<{
  kind: ScrollbarKind
  /** False when the engine showed the other kind; the result is then null. */
  shown: boolean
  windowWidth: number
  usableWidth: number
  result: T | null
}>

/**
 * Runs `check` on a page in a browser that shows each kind of scrollbar, at
 * one window size, and records the window width and the usable width. The
 * page needs content taller than the window, or no scrollbar shows.
 */
export async function checkWithEachScrollbar<T>(
  browserType: BrowserType,
  { baseURL, width, height }: Readonly<{ baseURL: string; width: number; height: number }>,
  check: (page: Page) => Promise<T>,
  prepare: (page: Page) => Promise<void>,
): Promise<ScrollbarCheck<T>[]> {
  const checks: ScrollbarCheck<T>[] = []
  for (const kind of scrollbarKinds) {
    const browser = await browserType.launch(launchOptionsFor(browserType.name(), kind))
    try {
      const page = await browser.newPage({ baseURL, viewport: { width, height } })
      await prepare(page)
      const { windowWidth, usableWidth } = await page.evaluate(() => ({
        windowWidth: window.innerWidth,
        usableWidth: document.documentElement.clientWidth,
      }))
      const shown = usableWidth < windowWidth === (kind === 'classic')
      checks.push({
        kind,
        shown,
        windowWidth,
        usableWidth,
        result: shown ? await check(page) : null,
      })
    } finally {
      await browser.close()
    }
  }
  return checks
}
