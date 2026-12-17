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
 * Measures the layout shift of a page from navigation to idle with the
 * browser's layout-shift entries, which only Chromium provides. Idle means the
 * load event has fired, the browser had an idle period and no shift followed
 * for one second. Shifts after user input do not count.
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
    await new Promise((resolve) => requestIdleCallback(resolve, { timeout: 2000 }))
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
