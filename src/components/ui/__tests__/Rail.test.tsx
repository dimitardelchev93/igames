import { act, fireEvent, render, screen, within } from '@testing-library/react'

import { scrollerAttribute } from '@/config/layoutAttributes'

import { Rail, RailItem } from '../Rail'
import { distanceToClear } from '../RailBehaviour'

type Box = { clientWidth: number; scrollWidth: number; scrollLeft: number }

let resizeCallbacks: (() => void)[] = []

class TestResizeObserver {
  constructor(private readonly callback: () => void) {
    resizeCallbacks.push(callback)
  }
  observe() {}
  disconnect() {
    resizeCallbacks = resizeCallbacks.filter((callback) => callback !== this.callback)
  }
}

function setBox(track: HTMLElement, box: Box) {
  Object.defineProperty(track, 'clientWidth', { configurable: true, value: box.clientWidth })
  Object.defineProperty(track, 'scrollWidth', { configurable: true, value: box.scrollWidth })
  track.scrollLeft = box.scrollLeft
}

function showRail(controls = true) {
  render(
    <Rail
      label="Providers"
      fade="end"
      controls={controls ? { previous: 'Previous providers', next: 'Next providers' } : undefined}
    >
      {['One', 'Two', 'Three'].map((name) => (
        <RailItem key={name}>
          <a href={`#${name}`}>{name}</a>
        </RailItem>
      ))}
    </Rail>,
  )
  return screen.getByRole('list', { name: 'Providers' })
}

function controlNamed(label: string): HTMLElement {
  const control = screen
    .getAllByRole('button', { hidden: true })
    .find((button) => button.textContent === label)
  if (!control) throw new Error(`No control labelled ${label}`)
  return control
}

beforeEach(() => {
  resizeCallbacks = []
  Reflect.deleteProperty(window, 'matchMedia')
  globalThis.ResizeObserver = TestResizeObserver as unknown as typeof ResizeObserver
})

describe('Rail', () => {
  it('renders a named list of items that is a declared sideways scroller', () => {
    const list = showRail(false)

    expect(list).toHaveAttribute(scrollerAttribute, '')
    expect(within(list).getAllByRole('listitem')).toHaveLength(3)
    expect(
      within(list)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['One', 'Two', 'Three'])
    expect(screen.queryByRole('button', { hidden: true })).toBeNull()
  })

  it('can take its name from a visible heading', () => {
    render(
      <>
        <h2 id="rail-heading">Game makers</h2>
        <Rail labelledBy="rail-heading">
          <RailItem>One</RailItem>
        </Rail>
      </>,
    )

    expect(screen.getByRole('list', { name: 'Game makers' })).toBeInTheDocument()
  })

  it('keeps the step controls out of the tab order and away from assistive technology', () => {
    showRail()

    for (const name of ['Previous providers', 'Next providers']) {
      const control = controlNamed(name)
      expect(control).toHaveAttribute('tabindex', '-1')
    }
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('shows each control only when the rail can move that way', () => {
    const list = showRail()
    const previous = controlNamed('Previous providers')
    const next = controlNamed('Next providers')

    act(() => {
      setBox(list, { clientWidth: 400, scrollWidth: 1000, scrollLeft: 0 })
      resizeCallbacks.forEach((callback) => callback())
    })
    expect(previous).not.toBeVisible()
    expect(next).toBeVisible()

    setBox(list, { clientWidth: 400, scrollWidth: 1000, scrollLeft: 300 })
    fireEvent.scroll(list)
    expect(previous).toBeVisible()
    expect(next).toBeVisible()

    setBox(list, { clientWidth: 400, scrollWidth: 1000, scrollLeft: 600 })
    fireEvent.scroll(list)
    expect(previous).toBeVisible()
    expect(next).not.toBeVisible()

    act(() => {
      setBox(list, { clientWidth: 1000, scrollWidth: 1000, scrollLeft: 0 })
      resizeCallbacks.forEach((callback) => callback())
    })
    expect(previous).not.toBeVisible()
    expect(next).not.toBeVisible()
  })

  it('steps one visible width less the fade, in each direction', () => {
    const list = showRail()
    list.style.scrollPaddingInlineEnd = '59px'
    const scrollBy = jest.fn()
    list.scrollBy = scrollBy as typeof list.scrollBy
    setBox(list, { clientWidth: 400, scrollWidth: 1000, scrollLeft: 300 })
    fireEvent.scroll(list)

    fireEvent.click(controlNamed('Next providers'))
    fireEvent.click(controlNamed('Previous providers'))

    expect(scrollBy.mock.calls).toEqual([
      [{ left: 341, behavior: 'smooth' }],
      [{ left: -341, behavior: 'smooth' }],
    ])
  })

  it('steps at once when the motion preference asks for less motion', () => {
    const matchMedia = jest.fn().mockReturnValue({ matches: true })
    window.matchMedia = matchMedia as typeof window.matchMedia
    const list = showRail()
    const scrollBy = jest.fn()
    list.scrollBy = scrollBy as typeof list.scrollBy
    setBox(list, { clientWidth: 400, scrollWidth: 1000, scrollLeft: 0 })
    fireEvent.scroll(list)

    fireEvent.click(controlNamed('Next providers'))

    expect(matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)')
    expect(scrollBy).not.toHaveBeenCalled()
    expect(list.scrollLeft).toBe(400)
  })

  it('keeps the focus where it is when a control is pressed with the mouse', () => {
    showRail()

    const pressed = fireEvent.mouseDown(controlNamed('Next providers'))

    expect(pressed).toBe(false)
  })

  it('measures how far a focused item is from clear of the fades, in whole pixels', () => {
    const track = document.createElement('ul')
    track.style.scrollPaddingInlineEnd = '59px'
    track.style.scrollPaddingInlineStart = '0px'
    const item = document.createElement('li')
    const place = (element: HTMLElement, left: number, right: number) => {
      element.getBoundingClientRect = () => ({ left, right }) as DOMRect
    }
    place(track, 0, 400)

    place(item, 100, 212)
    expect(distanceToClear(track, item)).toBe(0)
    place(item, 256, 368)
    expect(distanceToClear(track, item)).toBe(27)
    place(item, -40, 72)
    expect(distanceToClear(track, item)).toBe(-40)
    place(item, 256.4, 368.4)
    expect(distanceToClear(track, item)).toBe(28)
    place(item, -40.4, 71.6)
    expect(distanceToClear(track, item)).toBe(-41)
  })

  it('scrolls a focused item clear of the fade at once, with or without controls', () => {
    jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0)
      return 0
    })
    const list = showRail(false)
    list.style.scrollPaddingInlineEnd = '59px'
    list.getBoundingClientRect = () => ({ left: 0, right: 336 }) as DOMRect
    const scrollBy = jest.fn()
    list.scrollBy = scrollBy as typeof list.scrollBy
    const third = within(list).getAllByRole('listitem')[2]
    if (!third) throw new Error('The rail has no third item')
    third.getBoundingClientRect = () => ({ left: 256, right: 368 }) as DOMRect

    within(list).getByRole('link', { name: 'Three' }).focus()

    expect(scrollBy).not.toHaveBeenCalled()
    expect(list.scrollLeft).toBe(91)
  })

  it('corrects again when a late browser scroll settles with the focused item under the fade', () => {
    jest.useFakeTimers()
    jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0)
      return 0
    })
    const list = showRail(false)
    list.style.scrollPaddingInlineEnd = '59px'
    list.getBoundingClientRect = () => ({ left: 0, right: 336 }) as DOMRect
    const scrollBy = jest.fn()
    list.scrollBy = scrollBy as typeof list.scrollBy
    const third = within(list).getAllByRole('listitem')[2]
    if (!third) throw new Error('The rail has no third item')
    third.getBoundingClientRect = () => ({ left: 100, right: 212 }) as DOMRect
    within(list).getByRole('link', { name: 'Three' }).focus()
    act(() => {
      jest.advanceTimersByTime(300)
    })
    expect(list.scrollLeft).toBe(0)

    third.getBoundingClientRect = () => ({ left: 256, right: 368 }) as DOMRect
    fireEvent.scroll(list)
    act(() => {
      jest.advanceTimersByTime(100)
    })

    expect(scrollBy).not.toHaveBeenCalled()
    expect(list.scrollLeft).toBe(91)
    jest.useRealTimers()
  })
})
