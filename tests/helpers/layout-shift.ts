import type { Page } from '@playwright/test'

export type LayoutShiftEntry = Readonly<{ value: number; startTime: number; sources: string[] }>

type LayoutShiftTiming = PerformanceEntry & {
  value: number
  hadRecentInput: boolean
  sources?: ReadonlyArray<{ node?: Node | null }>
}

type LayoutShiftWindow = Window & { igamesLayoutShifts?: LayoutShiftEntry[] }

const quietPeriodMs = 1000

/**
 * A slow phone connection: 150 ms latency, 200 kB/s each way and a processor
 * four times slower. The page then paints before its fonts and the end of its
 * HTML arrive, which is when a late part can move what is painted.
 */
export const slowConnection = {
  latencyMs: 150,
  bytesPerSecond: 200_000,
  processorSlowdown: 4,
} as const

/**
 * Applies the slow connection to the page through the Chrome DevTools
 * protocol, with the cache off, so each load fetches each file again. Only
 * Chromium has this protocol. Call it before the page opens an address.
 */
export async function emulateSlowConnection(page: Page): Promise<void> {
  const session = await page.context().newCDPSession(page)
  await session.send('Network.enable')
  await session.send('Network.setCacheDisabled', { cacheDisabled: true })
  await session.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: slowConnection.latencyMs,
    downloadThroughput: slowConnection.bytesPerSecond,
    uploadThroughput: slowConnection.bytesPerSecond,
  })
  await session.send('Emulation.setCPUThrottlingRate', { rate: slowConnection.processorSlowdown })
}

/**
 * Measures the layout shift of a page from navigation to idle with the
 * browser's layout-shift entries, which only Chromium provides; another engine
 * gives no entries, so its total is always 0. Idle means the load event has
 * fired, the browser had an idle period (two animation frames in an engine with
 * no idle callback, such as WebKit) and no shift followed for one second.
 * Shifts after user input do not count.
 */
export async function measureLayoutShift(
  page: Page,
  path: string,
): Promise<{ total: number; entries: LayoutShiftEntry[] }> {
  await page.addInitScript(() => {
    const shiftWindow = window as LayoutShiftWindow
    shiftWindow.igamesLayoutShifts = []
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as LayoutShiftTiming[]) {
        if (!entry.hadRecentInput) {
          shiftWindow.igamesLayoutShifts?.push({
            value: entry.value,
            startTime: entry.startTime,
            sources: (entry.sources ?? []).map((source) =>
              source.node instanceof Element
                ? `<${source.node.tagName.toLowerCase()}${[...source.node.classList].map((name) => `.${name}`).join('')}>`
                : String(source.node?.nodeName),
            ),
          })
        }
      }
    }).observe({ type: 'layout-shift', buffered: true })
  })
  await page.goto(path, { waitUntil: 'load' })
  const entries = await page.evaluate(async (quietPeriod) => {
    const shiftWindow = window as LayoutShiftWindow
    await new Promise<void>((resolve) => {
      if ('requestIdleCallback' in window) {
        requestIdleCallback(() => resolve(), { timeout: 2000 })
      } else {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      }
    })
    await new Promise<void>((resolve) => {
      const check = () => {
        const lastShiftAt = shiftWindow.igamesLayoutShifts?.at(-1)?.startTime ?? 0
        if (performance.now() - lastShiftAt >= quietPeriod) {
          resolve()
        } else {
          setTimeout(check, 100)
        }
      }
      setTimeout(check, quietPeriod)
    })
    return shiftWindow.igamesLayoutShifts ?? []
  }, quietPeriodMs)
  return { total: entries.reduce((sum, entry) => sum + entry.value, 0), entries }
}

export type Box = Readonly<{ x: number; y: number; width: number; height: number }>

/**
 * A place where the browser may stop parsing the HTML and paint: right after
 * the first end tag `endTag` that follows the `after` text, or each text of
 * an `after` list in turn. `painted` selects the element that is on screen
 * at that moment.
 */
export type HtmlCut = Readonly<{
  after: string | readonly string[]
  endTag: string
  painted: string
}>

/**
 * The index just after the cut in the HTML, or an error that names the
 * missing text, so a changed page fails with a clear message.
 */
export function findCutIndex(html: string, { after, endTag }: HtmlCut): number {
  let start = 0
  for (const text of typeof after === 'string' ? [after] : after) {
    start = html.indexOf(text, start)
    if (start < 0) {
      throw new Error(`The HTML holds no "${text}" at the expected place.`)
    }
  }
  const end = html.indexOf(endTag, start)
  if (end < 0) {
    throw new Error(`The HTML holds no "${endTag}" after "${String(after)}".`)
  }
  return end + endTag.length
}

async function readPaintedBox(page: Page, selector: string): Promise<Box> {
  await page.evaluate(() => document.fonts.ready)
  return page
    .locator(selector)
    .first()
    .evaluate((element) => {
      const { x, y, width, height } = element.getBoundingClientRect()
      return { x, y, width, height }
    })
}

/**
 * The box of the painted element when the HTML ends at the cut, and its box
 * in the full page. The browser parses the HTML in parts and can paint after
 * any part, so the two must be equal. The cut document comes from the server
 * HTML through a route, and the scripts are blocked in both loads, so only
 * the HTML and the styles place the element. A first full load puts the fonts
 * and styles in the cache, so both measured loads use the same fonts.
 */
export async function readBoxAtCutAndAtEnd(
  page: Page,
  path: string,
  cut: HtmlCut,
): Promise<{ atCut: Box; atEnd: Box }> {
  const html = await (await page.request.get(path)).text()
  const cutIndex = findCutIndex(html, cut)
  await page.route('**/*.js', (route) => route.abort())
  await page.goto(path)
  await page.evaluate(() => document.fonts.ready)

  const isDocument = (url: URL) => url.pathname === path
  await page.route(isDocument, (route) =>
    route.fulfill({ status: 200, contentType: 'text/html', body: html.slice(0, cutIndex) }),
  )
  await page.goto(path)
  const atCut = await readPaintedBox(page, cut.painted)

  await page.unroute(isDocument)
  await page.goto(path)
  const atEnd = await readPaintedBox(page, cut.painted)
  return { atCut, atEnd }
}
