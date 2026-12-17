import type { Page } from '@playwright/test'

import { findContainerProbeWidths } from './layout'
import {
  containerBreakpoints,
  coreWidths,
  mediaBreakpointProbeWidths,
  supportedWidthRange,
  testWidths,
  uniqueAscending,
} from './widths'

export type SweepPlan = Readonly<{ widths: number[]; containersNotOnPage: string[] }>

/**
 * The widths that the sweep checks in one engine. Chromium checks the 23 test
 * widths and each breakpoint one pixel below, at and one pixel above. Firefox
 * and WebKit check phone, tablet and desktop widths. A container breakpoint
 * whose container is not on the page yet is listed, not checked.
 */
export async function planSweep(page: Page, browserName: string): Promise<SweepPlan> {
  if (browserName !== 'chromium') {
    return { widths: [...coreWidths], containersNotOnPage: [] }
  }
  const widths: number[] = [...testWidths, ...mediaBreakpointProbeWidths()]
  const containersNotOnPage: string[] = []
  for (const breakpoint of containerBreakpoints) {
    const probeWidths = await findContainerProbeWidths(page, breakpoint, supportedWidthRange)
    if (probeWidths) {
      widths.push(...probeWidths)
    } else {
      containersNotOnPage.push(`${breakpoint.name} (container ${breakpoint.container})`)
    }
  }
  return { widths: uniqueAscending(widths), containersNotOnPage }
}
