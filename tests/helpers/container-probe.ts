import type { Page } from '@playwright/test'

import type { ContainerBreakpoint } from './breakpoints'
import { setWindowWidth } from './layout'
import { uniqueAscending } from './widths'

/**
 * A component and one container breakpoint that it uses. `component` is a
 * CSS selector of the component element; the probe measures the nearest
 * ancestor of that element that is a size query container with the
 * breakpoint's container name, which is the container its query sees.
 */
export type ContainerProbe = Readonly<{ breakpoint: ContainerBreakpoint; component: string }>

export type ContainerWidthReading =
  | Readonly<{ state: 'found'; width: number; depth: number }>
  | Readonly<{ state: 'no-component' | 'no-container' }>

export type CrossingDirection = 'up' | 'down'

/**
 * A window width where the container of a component reaches or leaves a
 * breakpoint. `windowWidth` is the first width of the new state while the
 * window grows: up means the container reaches the breakpoint there, down
 * means it gets narrower than the breakpoint there.
 */
export type ContainerCrossing = Readonly<{
  breakpoint: string
  container: string
  component: string
  windowWidth: number
  direction: CrossingDirection
}>

/**
 * The content box width of the query container that a component sees: the
 * size that its container queries compare. The border box would include
 * padding, border and a scrollbar of the container.
 */
export async function readQueryContainerWidth(
  page: Page,
  component: string,
  containerName: string,
): Promise<ContainerWidthReading> {
  return page.evaluate(
    ({ component, containerName }) => {
      const element = document.querySelector(component)
      if (!element) {
        return { state: 'no-component' as const }
      }
      let depth = 0
      for (let node = element.parentElement; node; node = node.parentElement) {
        depth += 1
      }
      for (let ancestor = element.parentElement; ancestor; ancestor = ancestor.parentElement) {
        depth -= 1
        const style = getComputedStyle(ancestor)
        const isSizeContainer =
          style.containerType === 'inline-size' || style.containerType === 'size'
        if (isSizeContainer && style.containerName.split(' ').includes(containerName)) {
          const px = (value: string) => Number.parseFloat(value) || 0
          const borders = px(style.borderLeftWidth) + px(style.borderRightWidth)
          const padding = px(style.paddingLeft) + px(style.paddingRight)
          const scrollbar = Math.max(0, ancestor.offsetWidth - ancestor.clientWidth - borders)
          const width = ancestor.getBoundingClientRect().width - borders - padding - scrollbar
          return { state: 'found' as const, width, depth }
        }
      }
      return { state: 'no-container' as const }
    },
    { component, containerName },
  )
}

/**
 * Splits a window range into layout ranges. Each boundary starts a new range,
 * because the layout can change there.
 */
function splitRange([minimum, maximum]: readonly [number, number], boundaries: number[]) {
  const starts = uniqueAscending([
    minimum,
    ...boundaries.filter((width) => width > minimum && width <= maximum),
  ])
  return starts.map((start, index) => [start, (starts[index + 1] ?? maximum + 1) - 1] as const)
}

async function findCrossingsOfProbe(
  page: Page,
  probe: ContainerProbe,
  range: readonly [number, number],
  boundaries: number[],
): Promise<ContainerCrossing[]> {
  const { breakpoint, component } = probe
  const reachesAt = async (windowWidth: number) => {
    await setWindowWidth(page, windowWidth)
    const reading = await readQueryContainerWidth(page, component, breakpoint.container)
    return reading.state === 'found' && reading.width >= breakpoint.width
  }
  const crossing = (windowWidth: number, reaches: boolean): ContainerCrossing => ({
    breakpoint: breakpoint.name,
    container: breakpoint.container,
    component,
    windowWidth,
    direction: reaches ? 'up' : 'down',
  })

  const crossings: ContainerCrossing[] = []
  let stateBefore: boolean | null = null
  for (const [start, end] of splitRange(range, boundaries)) {
    const stateAtStart = await reachesAt(start)
    if (stateBefore !== null && stateAtStart !== stateBefore) {
      crossings.push(crossing(start, stateAtStart))
    }
    const stateAtEnd: boolean = end > start ? await reachesAt(end) : stateAtStart
    if (stateAtEnd !== stateAtStart) {
      let oldState = start
      let newState = end
      while (newState - oldState > 1) {
        const middle = Math.floor((oldState + newState) / 2)
        if ((await reachesAt(middle)) === stateAtEnd) {
          newState = middle
        } else {
          oldState = middle
        }
      }
      crossings.push(crossing(newState, stateAtEnd))
    }
    stateBefore = stateAtEnd
  }
  return crossings
}

/**
 * Finds each window width in the range where the container of each probe
 * crosses its breakpoint. A layout range ends at each media breakpoint and at
 * each crossing of an outer container, because the layout changes there; in
 * one range a container changes in one direction, so a search in each range
 * also finds a container that gets narrower while the window grows. Outer
 * containers are searched first. A probe whose component or container is
 * not on the page is left out; `planSweep` reports it.
 */
export async function findContainerCrossings(
  page: Page,
  probes: readonly ContainerProbe[],
  { range, mediaWidths }: Readonly<{ range: readonly [number, number]; mediaWidths: number[] }>,
): Promise<ContainerCrossing[]> {
  const depths = new Map<ContainerProbe, number>()
  for (const probe of probes) {
    const reading = await readQueryContainerWidth(page, probe.component, probe.breakpoint.container)
    if (reading.state === 'found') {
      depths.set(probe, reading.depth)
    }
  }
  const outerFirst = [...depths.keys()].sort(
    (left, right) => (depths.get(left) ?? 0) - (depths.get(right) ?? 0),
  )
  const crossings: ContainerCrossing[] = []
  for (const probe of outerFirst) {
    const boundaries = [...mediaWidths, ...crossings.map(({ windowWidth }) => windowWidth)]
    crossings.push(...(await findCrossingsOfProbe(page, probe, range, boundaries)))
  }
  return crossings.sort((left, right) => left.windowWidth - right.windowWidth)
}
