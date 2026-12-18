import { act, fireEvent, render, screen, within } from '@testing-library/react'
import type { ReactElement } from 'react'
import { renderToString } from 'react-dom/server'

import { scrollerAttribute } from '@/config/layoutAttributes'

import { Rail, RailItem } from '../Rail'
import { distanceToClear } from '../railGeometry'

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

const slideLabels = ['Slide 1 of 4', 'Slide 2 of 4', 'Slide 3 of 4', 'Slide 4 of 4']

/** The promotion rail at 1600 px: four 512 px slides in 1600 px, so the largest scroll is 624 px. */
function shapeLikePromotions(list: HTMLElement, scrollLeft = 0) {
  setBox(list, { clientWidth: 1600, scrollWidth: 2224, scrollLeft })
  list.getBoundingClientRect = () => ({ left: 0, right: 1600 }) as DOMRect
  within(list)
    .getAllByRole('listitem')
    .forEach((item, index) => {
      item.getBoundingClientRect = () => ({ left: index * 512 - list.scrollLeft }) as DOMRect
    })
  act(() => {
    resizeCallbacks.forEach((callback) => callback())
  })
}

type PaginatedOptions = Readonly<{ controls?: boolean; snap?: 'start'; mouseDrag?: boolean }>

function paginatedRail({ controls = false, snap, mouseDrag = false }: PaginatedOptions = {}) {
  return (
    <Rail
      label="Promotions"
      pagination={{ label: 'Promotions slides', slideLabels, tone: 'subtle' }}
      controls={controls ? { previous: 'Previous slide', next: 'Next slide' } : undefined}
      snap={snap}
      mouseDrag={mouseDrag}
    >
      {slideLabels.map((name) => (
        <RailItem key={name}>
          <a href={`#${name.replaceAll(' ', '-')}`}>{name}</a>
        </RailItem>
      ))}
    </Rail>
  )
}

function showPaginatedRail(options: PaginatedOptions = {}) {
  const { container } = render(paginatedRail(options))
  const list = screen.getByRole('list', { name: 'Promotions' })
  const scrollTo = jest.fn()
  list.scrollTo = scrollTo as typeof list.scrollTo
  shapeLikePromotions(list)
  return { list, scrollTo, container }
}

function currentDot(): string | null {
  const group = screen.getByRole('group', { name: 'Promotions slides' })
  const current = within(group)
    .getAllByRole('button')
    .find((dot) => dot.getAttribute('aria-current') === 'true')
  return current?.textContent ?? null
}

/** The scrolling comes to rest: the browser sends `scrollend`. */
function settle(list: HTMLElement) {
  fireEvent(list, new Event('scrollend'))
}

/** Runs a test as in a browser that has no `scrollend` event. */
function withoutScrollEnd(run: () => void) {
  let owner: object | null = window
  while (owner && !Object.prototype.hasOwnProperty.call(owner, 'onscrollend')) {
    owner = Object.getPrototypeOf(owner) as object | null
  }
  const descriptor = owner ? Object.getOwnPropertyDescriptor(owner, 'onscrollend') : undefined
  if (owner) Reflect.deleteProperty(owner, 'onscrollend')
  try {
    run()
  } finally {
    if (owner && descriptor) Object.defineProperty(owner, 'onscrollend', descriptor)
  }
}

describe('Rail focus after a press', () => {
  it('leaves an item that a pointer press focuses where the visitor pressed it', () => {
    jest.useFakeTimers()
    jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0)
      return 0
    })
    const list = showRail(false)
    list.style.scrollPaddingInlineEnd = '59px'
    list.getBoundingClientRect = () => ({ left: 0, right: 336 }) as DOMRect
    const third = within(list).getAllByRole('listitem')[2]
    if (!third) throw new Error('The rail has no third item')
    third.getBoundingClientRect = () => ({ left: 256, right: 368 }) as DOMRect
    const link = within(list).getByRole('link', { name: 'Three' })

    fireEvent.pointerDown(link)
    link.focus()
    act(() => {
      jest.advanceTimersByTime(800)
    })
    expect(list.scrollLeft).toBe(0)

    fireEvent.pointerUp(window)
    act(() => {
      jest.advanceTimersByTime(0)
    })
    link.blur()
    link.focus()
    expect(list.scrollLeft).toBe(91)
    jest.useRealTimers()
  })
})

describe('Rail with pagination', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('renders the dots in the server HTML, after the row, with the first slide current', () => {
    document.body.innerHTML = renderToString(paginatedRail())

    const list = screen.getByRole('list', { name: 'Promotions' })
    const group = screen.getByRole('group', { name: 'Promotions slides' })
    expect(list.compareDocumentPosition(group)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    const dots = within(group).getAllByRole('button')
    expect(dots.map((dot) => dot.textContent)).toEqual(slideLabels)
    expect(dots.map((dot) => dot.getAttribute('aria-current'))).toEqual(['true', null, null, null])
    document.body.innerHTML = ''
  })

  it('needs one slide label for each item', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})

    expect(() =>
      render(
        <Rail
          label="Promotions"
          pagination={{ label: 'Promotions slides', slideLabels: ['Only one'], tone: 'subtle' }}
        >
          <RailItem>One</RailItem>
          <RailItem>Two</RailItem>
        </Rail>,
      ),
    ).toThrow('2 items, 1 labels')
  })

  it('glides to the slide of a pressed dot and makes it current at once', () => {
    const { scrollTo } = showPaginatedRail()

    fireEvent.click(screen.getByRole('button', { name: 'Slide 3 of 4' }))

    expect(scrollTo).toHaveBeenCalledWith({ left: 416, behavior: 'smooth' })
    expect(currentDot()).toBe('Slide 3 of 4')
  })

  it('gives each dot its own place when the end slides cannot reach the start', () => {
    const { list, scrollTo } = showPaginatedRail()

    for (const [name, target] of [
      ['Slide 2 of 4', 208],
      ['Slide 3 of 4', 416],
      ['Slide 4 of 4', 624],
    ] as const) {
      fireEvent.click(screen.getByRole('button', { name }))
      expect(scrollTo).toHaveBeenLastCalledWith({ left: target, behavior: 'smooth' })
      list.scrollLeft = target
      fireEvent.scroll(list)
      settle(list)
      expect(currentDot()).toBe(name)
    }
  })

  it('jumps to the slide when the motion preference asks for less motion', () => {
    window.matchMedia = jest.fn().mockReturnValue({ matches: true }) as typeof window.matchMedia
    const { list, scrollTo } = showPaginatedRail()

    fireEvent.click(screen.getByRole('button', { name: 'Slide 4 of 4' }))

    expect(scrollTo).not.toHaveBeenCalled()
    expect(list.scrollLeft).toBe(624)
  })

  it('keeps the picked dot current while its glide passes other slides', () => {
    const { list } = showPaginatedRail()

    fireEvent.click(screen.getByRole('button', { name: 'Slide 4 of 4' }))
    for (const position of [100, 250, 400]) {
      list.scrollLeft = position
      fireEvent.scroll(list)
      act(() => {
        jest.advanceTimersByTime(20)
      })
      expect(currentDot()).toBe('Slide 4 of 4')
    }
  })

  it('marks the slide at the position when a scroll settles', () => {
    const { list } = showPaginatedRail()

    list.scrollLeft = 230
    fireEvent.scroll(list)
    expect(currentDot()).toBe('Slide 1 of 4')
    settle(list)

    expect(currentDot()).toBe('Slide 2 of 4')
  })

  it('takes a quiet time of 100 ms as the settle where the browser has no scrollend event', () => {
    withoutScrollEnd(() => {
      const { list } = showPaginatedRail()

      list.scrollLeft = 230
      fireEvent.scroll(list)
      act(() => {
        jest.advanceTimersByTime(90)
      })
      expect(currentDot()).toBe('Slide 1 of 4')
      list.scrollLeft = 440
      fireEvent.scroll(list)
      act(() => {
        jest.advanceTimersByTime(90)
      })
      expect(currentDot()).toBe('Slide 1 of 4')
      act(() => {
        jest.advanceTimersByTime(10)
      })

      expect(currentDot()).toBe('Slide 3 of 4')
    })
  })

  it('starts at the slide of a restored scroll position', () => {
    render(paginatedRail())
    const list = screen.getByRole('list', { name: 'Promotions' })

    shapeLikePromotions(list, 410)

    expect(currentDot()).toBe('Slide 3 of 4')
  })

  it('steps to the previous and the next slide with the controls', () => {
    const { list, scrollTo } = showPaginatedRail({ controls: true })

    fireEvent.click(controlNamed('Next slide'))
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 208, behavior: 'smooth' })
    expect(currentDot()).toBe('Slide 2 of 4')
    list.scrollLeft = 208
    fireEvent.scroll(list)
    settle(list)

    fireEvent.click(controlNamed('Next slide'))
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 416, behavior: 'smooth' })
    list.scrollLeft = 416
    fireEvent.scroll(list)
    settle(list)
    fireEvent.click(controlNamed('Previous slide'))
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 208, behavior: 'smooth' })
    expect(currentDot()).toBe('Slide 2 of 4')
  })

  it('snaps each item to its start and keeps a picked dot that shares the end target', () => {
    const { list, scrollTo, container } = showPaginatedRail({ snap: 'start' })
    expect(container.innerHTML).toContain('data-snap="start"')

    fireEvent.click(screen.getByRole('button', { name: 'Slide 3 of 4' }))
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 624, behavior: 'smooth' })
    list.scrollLeft = 624
    fireEvent.scroll(list)
    settle(list)
    expect(currentDot()).toBe('Slide 3 of 4')

    list.scrollLeft = 512
    fireEvent.scroll(list)
    settle(list)
    list.scrollLeft = 624
    fireEvent.scroll(list)
    settle(list)
    expect(currentDot()).toBe('Slide 4 of 4')
  })

  it('keeps the focus on a pressed dot', () => {
    showPaginatedRail()
    const dot = screen.getByRole('button', { name: 'Slide 2 of 4' })
    dot.focus()

    fireEvent.click(dot)

    expect(dot).toHaveFocus()
  })
})

describe('Rail controls that show on hover', () => {
  it('marks only a rail with controls that asks for it', () => {
    const marked = (rail: ReactElement) => {
      const { container, unmount } = render(rail)
      const html = container.innerHTML
      unmount()
      return html.includes('data-controls-reveal="hover"')
    }
    const controls = { previous: 'Previous', next: 'Next' }

    expect(
      marked(
        <Rail label="Hover" controls={controls} controlsReveal="hover">
          <RailItem>One</RailItem>
        </Rail>,
      ),
    ).toBe(true)
    expect(
      marked(
        <Rail label="Reach" controls={controls}>
          <RailItem>One</RailItem>
        </Rail>,
      ),
    ).toBe(false)
    expect(
      marked(
        <Rail label="None" controlsReveal="hover">
          <RailItem>One</RailItem>
        </Rail>,
      ),
    ).toBe(false)
  })
})

type PointerInit = Readonly<{
  clientX: number
  pointerType?: string
  button?: number
  buttons?: number
  pointerId?: number
  ctrlKey?: boolean
}>

function firePointer(type: string, target: EventTarget, init: PointerInit): Event {
  const { pointerType = 'mouse', pointerId = 1, button = 0, buttons = 1, ...rest } = init
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, button, buttons, ...rest })
  Object.defineProperties(event, {
    pointerId: { value: pointerId },
    pointerType: { value: pointerType },
  })
  target.dispatchEvent(event)
  return event
}

function showDragRail(mouseDrag = true) {
  const { container } = render(
    <Rail label="Providers" fade="end" mouseDrag={mouseDrag}>
      {['One', 'Two', 'Three'].map((name) => (
        <RailItem key={name}>
          <a href={`#${name}`}>{name}</a>
        </RailItem>
      ))}
    </Rail>,
  )
  const list = screen.getByRole('list', { name: 'Providers' })
  setBox(list, { clientWidth: 400, scrollWidth: 1000, scrollLeft: 300 })
  return { list, container, link: within(list).getByRole('link', { name: 'Two' }) }
}

function nextTask() {
  return act(() => new Promise((resolve) => setTimeout(resolve, 0)))
}

describe('Rail mouse drag', () => {
  it('drags the row in whole pixels after a small sideways movement', () => {
    const { list, link } = showDragRail()

    firePointer('pointerdown', link, { clientX: 100 })
    firePointer('pointermove', window, { clientX: 104 })
    expect(list.scrollLeft).toBe(300)
    expect(list).not.toHaveAttribute('data-dragging')

    firePointer('pointermove', window, { clientX: 150.4 })
    expect(list.scrollLeft).toBe(250)
    expect(list).toHaveAttribute('data-dragging')

    firePointer('pointermove', window, { clientX: 20 })
    expect(list.scrollLeft).toBe(380)
    firePointer('pointerup', window, { clientX: 20, buttons: 0 })
    expect(list).not.toHaveAttribute('data-dragging')
  })

  it('stops only the click that ends a real drag', async () => {
    const { link } = showDragRail()

    firePointer('pointerdown', link, { clientX: 100 })
    firePointer('pointermove', window, { clientX: 40 })
    firePointer('pointerup', link, { clientX: 40, buttons: 0 })
    expect(fireEvent.click(link)).toBe(false)

    await nextTask()
    firePointer('pointerdown', link, { clientX: 100 })
    firePointer('pointerup', link, { clientX: 100, buttons: 0 })
    expect(fireEvent.click(link)).toBe(true)
  })

  it('lets a plain click, a click with a modifier key and a middle click reach the link', async () => {
    const { link } = showDragRail()

    firePointer('pointerdown', link, { clientX: 100 })
    firePointer('pointermove', window, { clientX: 103 })
    firePointer('pointerup', link, { clientX: 103, buttons: 0 })
    expect(fireEvent.click(link)).toBe(true)

    firePointer('pointerdown', link, { clientX: 100, ctrlKey: true })
    firePointer('pointerup', link, { clientX: 100, buttons: 0, ctrlKey: true })
    expect(fireEvent.click(link, { ctrlKey: true })).toBe(true)

    firePointer('pointerdown', link, { clientX: 100, button: 1, buttons: 4 })
    firePointer('pointermove', window, { clientX: 20, buttons: 4 })
    expect(fireEvent.mouseDown(link, { button: 1 })).toBe(true)
    await nextTask()
    expect(fireEvent(link, new MouseEvent('auxclick', { bubbles: true, button: 1 }))).toBe(true)
  })

  it('ends a drag that is released outside the row, and one that the browser cancels', async () => {
    const { list, link } = showDragRail()

    firePointer('pointerdown', link, { clientX: 100 })
    firePointer('pointermove', window, { clientX: 60 })
    firePointer('pointerup', document.body, { clientX: 60, buttons: 0 })
    expect(list).not.toHaveAttribute('data-dragging')
    await nextTask()

    firePointer('pointerdown', link, { clientX: 100 })
    firePointer('pointermove', window, { clientX: 60 })
    firePointer('pointercancel', window, { clientX: 60, buttons: 0 })
    expect(list).not.toHaveAttribute('data-dragging')
    expect(fireEvent.click(link)).toBe(true)

    const scrollLeft = list.scrollLeft
    firePointer('pointermove', window, { clientX: 0 })
    expect(list.scrollLeft).toBe(scrollLeft)
  })

  it('keeps the focus and the selection where they are and starts no native drag', () => {
    const { link } = showDragRail()

    expect(fireEvent.mouseDown(link, { button: 0 })).toBe(false)
    expect(fireEvent.dragStart(link)).toBe(false)
  })

  it('leaves touch to the native scroll', () => {
    const { list, link } = showDragRail()

    firePointer('pointerdown', link, { clientX: 100, pointerType: 'touch' })
    firePointer('pointermove', window, { clientX: 20, pointerType: 'touch' })

    expect(list.scrollLeft).toBe(300)
    expect(list).not.toHaveAttribute('data-dragging')
  })

  it('is off unless the rail asks for it', () => {
    const { list, link, container } = showDragRail(false)

    firePointer('pointerdown', link, { clientX: 100 })
    firePointer('pointermove', window, { clientX: 20 })

    expect(list.scrollLeft).toBe(300)
    expect(fireEvent.mouseDown(link, { button: 0 })).toBe(true)
    expect(container.innerHTML).not.toContain('data-drag')
  })

  it('settles a snapping rail on the nearest slide at the release', () => {
    const { list, scrollTo } = showPaginatedRail({ snap: 'start', mouseDrag: true })
    const link = within(list).getByRole('link', { name: 'Slide 1 of 4' })

    firePointer('pointerdown', link, { clientX: 400 })
    firePointer('pointermove', window, { clientX: 100 })
    expect(list.scrollLeft).toBe(300)
    firePointer('pointerup', window, { clientX: 100, buttons: 0 })

    expect(scrollTo).toHaveBeenCalledWith({ left: 512, behavior: 'smooth' })
  })
})

describe('Rail that keeps the current item clear', () => {
  const itemWidth = 90
  const itemPitch = 100
  let keepClearCallbacks: (() => void)[] = []

  class KeepClearResizeObserver {
    constructor(private readonly callback: () => void) {
      keepClearCallbacks.push(callback)
    }
    observe() {}
    unobserve() {}
    disconnect() {
      keepClearCallbacks = keepClearCallbacks.filter((callback) => callback !== this.callback)
    }
  }

  function CategoryRail({ current }: Readonly<{ current: number }>) {
    return (
      <Rail label="Categories" fade="end" keepCurrentClear>
        {['All', 'Slots', 'Live', 'Table', 'Cards', 'Weekly'].map((name, index) => (
          <RailItem key={name}>
            <a href={`#${name}`} aria-current={index === current ? 'page' : undefined}>
              {name}
            </a>
          </RailItem>
        ))}
      </Rail>
    )
  }

  /** A row 336 px wide with a 59 px fade, each item 90 px wide at a 100 px pitch. */
  function laidOut(list: HTMLElement): HTMLElement {
    list.style.scrollPaddingInlineEnd = '59px'
    list.getBoundingClientRect = () => ({ left: 0, right: 336, width: 336 }) as DOMRect
    within(list)
      .getAllByRole('listitem')
      .forEach((item, index) => {
        item.getBoundingClientRect = () => {
          const left = index * itemPitch - list.scrollLeft
          return { left, right: left + itemWidth, width: itemWidth } as DOMRect
        }
      })
    return list
  }

  function showCategoryRail(current: number) {
    const view = render(<CategoryRail current={current} />)
    const list = laidOut(screen.getByRole('list', { name: 'Categories' }))
    return { view, list }
  }

  function measureAgain() {
    act(() => {
      keepClearCallbacks.forEach((callback) => callback())
    })
  }

  /** The rail sees a new `aria-current` through a mutation record, which comes in a microtask. */
  async function changeCurrent(view: ReturnType<typeof render>, current: number) {
    view.rerender(<CategoryRail current={current} />)
    await act(() => Promise.resolve())
  }

  beforeEach(() => {
    keepClearCallbacks = []
    globalThis.ResizeObserver = KeepClearResizeObserver as unknown as typeof ResizeObserver
  })

  it('moves the row so that the current item ends before the fade', () => {
    const { list } = showCategoryRail(5)

    measureAgain()

    expect(list.scrollLeft).toBe(313)
  })

  it('moves the row again when the current item changes', async () => {
    const { view, list } = showCategoryRail(5)
    measureAgain()

    await changeCurrent(view, 0)

    expect(list.scrollLeft).toBe(0)
  })

  it('leaves the row where the visitor moved it, until the current item changes', async () => {
    const { view, list } = showCategoryRail(5)
    fireEvent.wheel(list)
    list.scrollLeft = 40

    measureAgain()
    expect(list.scrollLeft).toBe(40)

    await changeCurrent(view, 4)
    expect(list.scrollLeft).toBe(213)
  })

  it.each(['data-dragging', 'data-coasting'])(
    'leaves the row alone while the track has %s',
    (name) => {
      const { list } = showCategoryRail(5)
      list.setAttribute(name, '')

      measureAgain()

      expect(list.scrollLeft).toBe(0)
    },
  )

  it('leaves the row to the focus correction while an item has keyboard focus', () => {
    const { list } = showCategoryRail(5)
    within(list).getByRole('link', { name: 'All' }).focus()

    measureAgain()

    expect(list.scrollLeft).toBe(0)
  })

  it('does nothing without the option', () => {
    render(
      <Rail label="Plain" fade="end">
        <RailItem>
          <a href="#one" aria-current="page">
            One
          </a>
        </RailItem>
      </Rail>,
    )
    const list = laidOut(screen.getByRole('list', { name: 'Plain' }))
    list.getBoundingClientRect = () => ({ left: 0, right: 50, width: 50 }) as DOMRect

    measureAgain()

    expect(list.scrollLeft).toBe(0)
  })
})
