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
