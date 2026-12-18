import type { Page } from '@playwright/test'

import {
  isContainerBreakpoint,
  isMediaBreakpoint,
  readBreakpoints,
  type Breakpoint,
} from './breakpoints'
import {
  findContainerCrossings,
  readQueryContainerWidth,
  type ContainerCrossing,
  type ContainerProbe,
} from './container-probe'
import type { RequiredContainer } from './routes'
import { aroundWidth, supportedWidthRange, testWidths, uniqueAscending } from './widths'

/**
 * The plan of the width sweep for one page. Each engine gets the same plan.
 *
 * - `widths`: the test widths, each media breakpoint and each container
 *   crossing one pixel below, at and above, visited while the window grows.
 * - `returnWidths`: the breakpoint and crossing widths again, visited while
 *   the window gets narrower, so each one is reached from both sides.
 * - `missingComponents`: required components or containers that are not on
 *   the page; each one fails the sweep.
 * - `unlistedBreakpoints`: container breakpoints whose container the route
 *   does not require yet; each one is an annotation.
 */
export type SweepPlan = Readonly<{
  widths: number[]
  returnWidths: number[]
  crossings: ContainerCrossing[]
  missingComponents: string[]
  unlistedBreakpoints: string[]
}>

async function findMissingComponents(
  page: Page,
  requiredContainers: readonly RequiredContainer[],
): Promise<string[]> {
  const missing: string[] = []
  for (const { container, component } of requiredContainers) {
    const reading = await readQueryContainerWidth(page, component, container)
    if (reading.state === 'no-component') {
      missing.push(`component ${component} is not on the page`)
    } else if (reading.state === 'no-container') {
      missing.push(`component ${component} has no ancestor query container named ${container}`)
    }
  }
  return missing
}

/**
 * Plans the sweep of the page that is loaded. The container crossings are
 * measured in the page; the breakpoint list comes from the Sass list unless
 * a test passes its own.
 */
export async function planSweep(
  page: Page,
  { requiredContainers }: Readonly<{ requiredContainers: readonly RequiredContainer[] }>,
  breakpoints: readonly Breakpoint[] = readBreakpoints().breakpoints,
): Promise<SweepPlan> {
  const mediaWidths = breakpoints.filter(isMediaBreakpoint).map(({ width }) => width)
  const probes: ContainerProbe[] = []
  const unlistedBreakpoints: string[] = []
  for (const breakpoint of breakpoints.filter(isContainerBreakpoint)) {
    const components = requiredContainers.filter(
      ({ container }) => container === breakpoint.container,
    )
    if (components.length === 0) {
      unlistedBreakpoints.push(`${breakpoint.name} (container ${breakpoint.container})`)
    }
    probes.push(...components.map(({ component }) => ({ breakpoint, component })))
  }

  const missingComponents = await findMissingComponents(page, requiredContainers)
  const crossings = await findContainerCrossings(page, probes, {
    range: supportedWidthRange,
    mediaWidths,
  })
  const probeWidths = uniqueAscending([
    ...mediaWidths.flatMap(aroundWidth),
    ...crossings.flatMap(({ windowWidth }) => aroundWidth(windowWidth)),
  ]).filter((width) => width >= supportedWidthRange[0] && width <= supportedWidthRange[1])

  return {
    widths: uniqueAscending([...testWidths, ...probeWidths]),
    returnWidths: [...probeWidths].reverse(),
    crossings,
    missingComponents,
    unlistedBreakpoints,
  }
}
