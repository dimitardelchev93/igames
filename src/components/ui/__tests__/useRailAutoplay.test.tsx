import { act, fireEvent, render, screen } from '@testing-library/react'
import { Profiler, useCallback, useRef } from 'react'

import { motionBudget, resumeDelay } from '../railAutoplay'
import { useRailAutoplay } from '../useRailAutoplay'

const startDelay = 2000
let commits = 0
let rowWidth = 2000

function setLessMotion(less: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: less && query.includes('reduce'),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  })) as unknown as typeof window.matchMedia
}

function MovingRow() {
  const listRef = useRef<HTMLUListElement>(null)
  const trackOf = useCallback(() => listRef.current, [])
  useRailAutoplay(trackOf, true, startDelay)
  return (
    <div role="group" aria-label="Rail">
      <ul ref={listRef} aria-label="Row">
        <li>
          <a href="#one">One</a>
        </li>
      </ul>
    </div>
  )
}

function countCommit() {
  commits += 1
}

function showRow() {
  render(
    <Profiler id="row" onRender={countCommit}>
      <MovingRow />
    </Profiler>,
  )
  return screen.getByRole('list', { name: 'Row' })
}

function fireMousePointer(type: 'pointerenter' | 'pointerleave') {
  const event = new MouseEvent(type)
  Object.defineProperty(event, 'pointerType', { value: 'mouse' })
  fireEvent(screen.getByRole('group', { name: 'Rail' }), event)
}

function wait(time: number) {
  act(() => {
    jest.advanceTimersByTime(time)
  })
}

let frameRequests: jest.SpyInstance
let showOnScreen: (onscreen: boolean) => void = () => undefined

class FakeIntersectionObserver {
  constructor(private readonly report: IntersectionObserverCallback) {}
  observe() {
    showOnScreen = (onscreen) =>
      this.report(
        [{ isIntersecting: onscreen } as IntersectionObserverEntry],
        this as unknown as IntersectionObserver,
      )
    showOnScreen(true)
  }
  disconnect() {
    showOnScreen = () => undefined
  }
}

beforeEach(() => {
  jest.useFakeTimers()
  window.IntersectionObserver = FakeIntersectionObserver as unknown as typeof IntersectionObserver
  frameRequests = jest.spyOn(window, 'requestAnimationFrame')
  commits = 0
  rowWidth = 2000
  setLessMotion(false)
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get: () => 400,
  })
  Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
    configurable: true,
    get: () => rowWidth,
  })
})

afterEach(() => {
  jest.useRealTimers()
  frameRequests.mockRestore()
  Reflect.deleteProperty(window, 'IntersectionObserver')
  Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth')
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollWidth')
})

describe('useRailAutoplay', () => {
  it('waits for the start delay, then moves slowly with no React render for each frame', () => {
    const list = showRow()
    wait(startDelay - 100)
    expect(list.scrollLeft).toBe(0)

    const commitsSoFar = commits
    wait(3100)
    expect(list.scrollLeft).toBeGreaterThan(20)
    expect(list.scrollLeft).toBeLessThan(60)
    expect(commits).toBe(commitsSoFar)
  })

  it('does not move when the row fits', () => {
    rowWidth = 400
    const list = showRow()
    wait(10_000)
    expect(list.scrollLeft).toBe(0)
    expect(jest.getTimerCount()).toBe(0)
  })

  it('moves for five seconds of motion at most, then stays still with no frame work', () => {
    const list = showRow()
    wait(startDelay + motionBudget + 100)
    const stopped = list.scrollLeft
    expect(stopped).toBeGreaterThan(40)
    const requestsAtStop = frameRequests.mock.calls.length
    wait(60_000)
    expect(list.scrollLeft).toBe(stopped)
    expect(frameRequests.mock.calls.length).toBe(requestsAtStop)
    expect(jest.getTimerCount()).toBe(0)
  })

  it('holds while a mouse is over the rail, and the hold does not extend the budget', () => {
    const list = showRow()
    wait(startDelay + 1000)
    fireMousePointer('pointerenter')
    const held = list.scrollLeft
    wait(10_000)
    expect(list.scrollLeft).toBe(held)

    fireMousePointer('pointerleave')
    wait(resumeDelay - 100)
    expect(list.scrollLeft).toBe(held)
    wait(1000)
    expect(list.scrollLeft).toBeGreaterThan(held)
    wait(motionBudget - 1000)
    const stopped = list.scrollLeft
    wait(10_000)
    expect(list.scrollLeft).toBe(stopped)
  })

  it.each([
    ['manual input', (list: HTMLElement) => fireEvent.wheel(list)],
    ['keyboard focus', () => act(() => screen.getByRole('link', { name: 'One' }).focus())],
  ])('stops for this appearance after %s', (_, interact) => {
    const list = showRow()
    wait(startDelay + 1000)
    interact(list)
    const held = list.scrollLeft
    wait(60_000)
    expect(list.scrollLeft).toBe(held)
    expect(jest.getTimerCount()).toBe(0)
  })

  it('moves again when the rail comes back on the screen', () => {
    const list = showRow()
    wait(startDelay + motionBudget + 100)
    act(() => showOnScreen(false))
    act(() => showOnScreen(true))
    const before = list.scrollLeft
    wait(1000)
    expect(list.scrollLeft).toBeGreaterThan(before)
  })

  it('never moves with the reduced motion preference', () => {
    setLessMotion(true)
    const list = showRow()
    wait(60_000)
    expect(list.scrollLeft).toBe(0)
    expect(frameRequests).not.toHaveBeenCalled()
  })

  it('holds while the tab is hidden', () => {
    const list = showRow()
    wait(startDelay + 1000)
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
    fireEvent(document, new Event('visibilitychange'))
    const held = list.scrollLeft
    wait(60_000)
    expect(list.scrollLeft).toBe(held)
    expect(jest.getTimerCount()).toBe(0)
    Reflect.deleteProperty(document, 'hidden')
  })
})
