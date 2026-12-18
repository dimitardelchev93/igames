import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { useCallback, useRef } from 'react'

import { coastTimeConstant } from '../railMotion'
import { coastingAttribute, useRailDrag, type RailDragMotion } from '../useRailDrag'

type PointerInit = Readonly<{
  clientX: number
  time: number
  pointerType?: string
  button?: number
  buttons?: number
}>

function firePointer(type: string, target: EventTarget, init: PointerInit): Event {
  const { pointerType = 'mouse', button = 0, buttons = 1, time, clientX } = init
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, button, buttons, clientX })
  Object.defineProperties(event, {
    pointerId: { value: 1 },
    pointerType: { value: pointerType },
    timeStamp: { value: time },
  })
  target.dispatchEvent(event)
  return event
}

/** Animation frames that a test runs one at a time, with the time of each. */
let frames: FrameRequestCallback[] = []
let clock = 0
let frameRequests: jest.SpyInstance

function runFrame(time: number) {
  clock = time
  const due = frames
  frames = []
  act(() => due.forEach((callback) => callback(time)))
}

function runFramesUntil(end: number, step = 16) {
  for (let time = clock + step; time <= end && frames.length > 0; time += step) runFrame(time)
}

function setLessMotion(less: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: less && query.includes('reduce'),
    media: query,
  })) as unknown as typeof window.matchMedia
}

/** The types of the listeners that the hook holds on the window now. */
let windowListeners: Map<string, number>

function listenerCountOf(type: string): number {
  return windowListeners.get(type) ?? 0
}

function expectNoMotionLeft(list: HTMLElement) {
  expect(frames).toHaveLength(0)
  expect(list).not.toHaveAttribute(coastingAttribute)
  expect(list).not.toHaveAttribute('style')
  for (const type of ['pointerdown', 'wheel', 'touchstart', 'keydown', 'resize']) {
    expect(listenerCountOf(type)).toBe(0)
  }
}

function DragRow({
  motion,
  onRelease,
}: Readonly<{ motion?: RailDragMotion; onRelease: (track: HTMLElement) => void }>) {
  const listRef = useRef<HTMLUListElement>(null)
  const released = useRef(onRelease)
  const trackOf = useCallback(() => listRef.current, [])
  useRailDrag(trackOf, true, released, motion)
  return (
    <ul ref={listRef} aria-label="Row">
      {['One', 'Two', 'Three'].map((name) => (
        <li key={name}>
          <a href={`#${name}`}>{name}</a>
          <p>Text of {name}</p>
          <button type="button">Open {name}</button>
        </li>
      ))}
    </ul>
  )
}

function showRow(motion?: RailDragMotion) {
  const onRelease = jest.fn()
  const { unmount } = render(<DragRow motion={motion} onRelease={onRelease} />)
  const list = screen.getByRole('list', { name: 'Row' })
  Object.defineProperty(list, 'clientWidth', { configurable: true, value: 400 })
  Object.defineProperty(list, 'scrollWidth', { configurable: true, value: 2000 })
  list.scrollLeft = 300
  return { list, onRelease, unmount, link: within(list).getByRole('link', { name: 'Two' }) }
}

/** A drag to the left that ends with a speed of 1 px for each millisecond toward the end. */
function flick(link: HTMLElement) {
  firePointer('pointerdown', link, { clientX: 500, time: 1000 })
  firePointer('pointermove', window, { clientX: 480, time: 1010 })
  firePointer('pointermove', window, { clientX: 440, time: 1050 })
  firePointer('pointermove', window, { clientX: 400, time: 1090 })
  firePointer('pointerup', window, { clientX: 400, time: 1095, buttons: 0 })
}

beforeEach(() => {
  frames = []
  clock = 0
  windowListeners = new Map()
  const add = window.addEventListener.bind(window)
  const remove = window.removeEventListener.bind(window)
  jest.spyOn(window, 'addEventListener').mockImplementation((type, listener, options) => {
    windowListeners.set(type, listenerCountOf(type) + 1)
    add(type, listener, options)
  })
  jest.spyOn(window, 'removeEventListener').mockImplementation((type, listener, options) => {
    if (listenerCountOf(type) > 0) windowListeners.set(type, listenerCountOf(type) - 1)
    remove(type, listener, options)
  })
  setLessMotion(false)
  jest.spyOn(performance, 'now').mockImplementation(() => clock)
  frameRequests = jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    frames.push(callback)
    return frames.length
  })
  jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {
    frames = []
  })
})

afterEach(() => {
  jest.restoreAllMocks()
})

describe('useRailDrag with no motion', () => {
  it('leaves the row where the pointer left it and calls the release at once', () => {
    const { list, link, onRelease } = showRow()
    flick(link)
    expect(list.scrollLeft).toBe(400)
    expect(frames).toHaveLength(0)
    expect(onRelease).toHaveBeenCalledTimes(1)
  })
})

describe('useRailDrag coast', () => {
  it('coasts on after a flick and slows down until it rests', () => {
    const { list, link, onRelease } = showRow({ coast: true })
    flick(link)
    expect(list.scrollLeft).toBe(400)
    expect(list).toHaveAttribute(coastingAttribute)
    expect(list.style.scrollSnapType).toBe('none')
    expect(onRelease).not.toHaveBeenCalled()

    const positions: number[] = []
    for (let time = 16; frames.length > 0 && time < 5000; time += 16) {
      runFrame(time)
      positions.push(list.scrollLeft)
    }
    const steps = positions.slice(1).map((position, index) => position - (positions[index] ?? 0))
    expect(steps[0]).toBeGreaterThan(10)
    expect(steps.every((step) => step >= 0)).toBe(true)
    expect(steps.at(-1)).toBeLessThanOrEqual(1)
    expect(list.scrollLeft).toBe(400 + coastTimeConstant)
    expectNoMotionLeft(list)
    expect(onRelease).toHaveBeenCalledTimes(1)
    const requests = frameRequests.mock.calls.length
    runFrame(clock + 16)
    expect(frameRequests).toHaveBeenCalledTimes(requests)
  })

  it('holds the window listeners that stop the motion only while it runs', () => {
    const { list, link } = showRow({ coast: true })
    expect(listenerCountOf('wheel')).toBe(0)
    flick(link)
    for (const type of ['pointerdown', 'wheel', 'touchstart', 'keydown', 'resize']) {
      expect(listenerCountOf(type)).toBe(1)
    }
    runFramesUntil(5000)
    expectNoMotionLeft(list)
  })

  it('ends the motion on a resize and lets the rail settle again', () => {
    const { list, link, onRelease } = showRow({ coast: true })
    flick(link)
    runFrame(16)
    fireEvent(window, new Event('resize'))
    expectNoMotionLeft(list)
    expect(onRelease).toHaveBeenCalledTimes(1)
  })

  it('ends the motion when the rail goes away', () => {
    const { list, link, unmount } = showRow({ coast: true })
    flick(link)
    runFrame(16)
    expect(list).toHaveAttribute(coastingAttribute)
    unmount()
    expectNoMotionLeft(list)
  })

  it('stops at the end of the row', () => {
    const { list, link, onRelease } = showRow({ coast: true })
    list.scrollLeft = 1550
    firePointer('pointerdown', link, { clientX: 500, time: 1000 })
    firePointer('pointermove', window, { clientX: 400, time: 1050 })
    firePointer('pointermove', window, { clientX: 300, time: 1090 })
    firePointer('pointerup', window, { clientX: 300, time: 1095, buttons: 0 })
    runFramesUntil(2000)
    expect(list.scrollLeft).toBe(1600)
    expect(frames).toHaveLength(0)
    expect(onRelease).toHaveBeenCalledTimes(1)
  })

  it('does not coast when the pointer rested before the release', () => {
    const { list, link, onRelease } = showRow({ coast: true })
    firePointer('pointerdown', link, { clientX: 500, time: 1000 })
    firePointer('pointermove', window, { clientX: 400, time: 1050 })
    firePointer('pointerup', window, { clientX: 400, time: 1200, buttons: 0 })
    expect(frames).toHaveLength(0)
    expect(list.scrollLeft).toBe(400)
    expect(onRelease).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['a mouse press', (list: HTMLElement) => fireEvent.pointerDown(list)],
    ['a wheel', (list: HTMLElement) => fireEvent.wheel(list)],
    ['a touch', (list: HTMLElement) => fireEvent.touchStart(list)],
    ['a key', () => fireEvent.keyDown(document.body, { key: 'Tab' })],
  ])('stops at once on %s, with no release', (_, input) => {
    const { list, link, onRelease } = showRow({ coast: true })
    flick(link)
    runFrame(16)
    runFrame(32)
    const position = list.scrollLeft
    input(list)
    expectNoMotionLeft(list)
    expect(list.scrollLeft).toBe(position)
    expect(onRelease).not.toHaveBeenCalled()
  })

  it('stops the click of a press that stopped the coast, and only that click', async () => {
    const { link } = showRow({ coast: true })
    flick(link)
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)))
    runFrame(16)

    firePointer('pointerdown', link, { clientX: 300, time: 2000 })
    firePointer('pointerup', link, { clientX: 300, time: 2050, buttons: 0 })
    expect(fireEvent.click(link)).toBe(false)

    await act(() => new Promise((resolve) => setTimeout(resolve, 0)))
    firePointer('pointerdown', link, { clientX: 300, time: 3000 })
    firePointer('pointerup', link, { clientX: 300, time: 3050, buttons: 0 })
    expect(fireEvent.click(link)).toBe(true)
  })

  it('lets a new drag take the row from where the coast stopped', () => {
    const { list, link } = showRow({ coast: true })
    flick(link)
    runFrame(16)
    const position = list.scrollLeft
    firePointer('pointerdown', link, { clientX: 300, time: 2000 })
    firePointer('pointermove', window, { clientX: 320, time: 2020 })
    expect(list.scrollLeft).toBe(position - 20)
  })

  it('does not coast with the reduced motion preference', () => {
    setLessMotion(true)
    const { list, link, onRelease } = showRow({ coast: true })
    flick(link)
    expect(frames).toHaveLength(0)
    expect(list.scrollLeft).toBe(400)
    expect(onRelease).toHaveBeenCalledTimes(1)
  })
})

describe('useRailDrag resting positions', () => {
  const restingPositionsOf = () => [0, 208, 416, 624]

  it('glides to the resting position ahead of a flick and rests exactly on it', () => {
    const { list, link, onRelease } = showRow({ coast: true, restingPositionsOf })
    flick(link)
    expect(list).toHaveAttribute(coastingAttribute)
    runFramesUntil(1000)
    expect(list.scrollLeft).toBe(624)
    expect(list).not.toHaveAttribute(coastingAttribute)
    expect(onRelease).toHaveBeenCalledTimes(1)
  })

  it('glides back to the nearest position after a slow drag', () => {
    const { list, link, onRelease } = showRow({ restingPositionsOf })
    list.scrollLeft = 208
    firePointer('pointerdown', link, { clientX: 500, time: 1000 })
    firePointer('pointermove', window, { clientX: 420, time: 1500 })
    firePointer('pointerup', window, { clientX: 420, time: 1600, buttons: 0 })
    expect(list.scrollLeft).toBe(288)
    runFramesUntil(1000)
    expect(list.scrollLeft).toBe(208)
    expect(onRelease).toHaveBeenCalledTimes(1)
  })

  it('reaches only the next position from the start of the drag with one step', () => {
    const { list, link } = showRow({
      coast: true,
      oneStep: true,
      restingPositionsOf: () => [0, 400, 800, 1200],
    })
    list.scrollLeft = 0
    firePointer('pointerdown', link, { clientX: 500, time: 1000 })
    firePointer('pointermove', window, { clientX: 400, time: 1020 })
    firePointer('pointermove', window, { clientX: 200, time: 1060 })
    firePointer('pointerup', window, { clientX: 200, time: 1062, buttons: 0 })
    runFramesUntil(1000)
    expect(list.scrollLeft).toBe(400)
  })

  it('goes to the resting position at once with the reduced motion preference', () => {
    setLessMotion(true)
    const { list, link, onRelease } = showRow({ coast: true, restingPositionsOf })
    flick(link)
    expectNoMotionLeft(list)
    expect(frameRequests).not.toHaveBeenCalled()
    expect(list.scrollLeft).toBe(416)
    expect(onRelease).toHaveBeenCalledTimes(1)
  })

  it('needs no motion when the row is already at rest on a position', () => {
    const { list, link, onRelease } = showRow({ restingPositionsOf })
    list.scrollLeft = 416
    firePointer('pointerdown', link, { clientX: 500, time: 1000 })
    firePointer('pointermove', window, { clientX: 490, time: 1500 })
    firePointer('pointermove', window, { clientX: 500, time: 1600 })
    firePointer('pointerup', window, { clientX: 500, time: 1700, buttons: 0 })
    expect(frames).toHaveLength(0)
    expect(list.scrollLeft).toBe(416)
    expect(onRelease).toHaveBeenCalledTimes(1)
  })
})

describe('useRailDrag text', () => {
  it('lets a press on a native control focus it, and keeps the focus for a link', () => {
    showRow()
    expect(
      fireEvent.mouseDown(screen.getByRole('button', { name: 'Open Two' }), { button: 0 }),
    ).toBe(true)
    expect(fireEvent.mouseDown(screen.getByRole('link', { name: 'Two' }), { button: 0 })).toBe(
      false,
    )
  })

  it('lets a double click select a word and start no drag', () => {
    const { list } = showRow()
    const text = screen.getByText('Text of Two')
    firePointer('pointerdown', text, { clientX: 500, time: 1000 })
    expect(fireEvent.mouseDown(text, { button: 0, detail: 2 })).toBe(true)
    firePointer('pointermove', window, { clientX: 400, time: 1050 })
    firePointer('pointerup', window, { clientX: 400, time: 1060, buttons: 0 })
    expect(list.scrollLeft).toBe(300)
    expect(fireEvent.click(text, { detail: 2 })).toBe(true)
  })

  it('drags from text and keeps the text selection where it is', () => {
    const { list } = showRow()
    const text = screen.getByText('Text of Two')
    expect(fireEvent.mouseDown(text, { button: 0 })).toBe(false)
    firePointer('pointerdown', text, { clientX: 500, time: 1000 })
    firePointer('pointermove', window, { clientX: 400, time: 1050 })
    firePointer('pointerup', window, { clientX: 400, time: 1060, buttons: 0 })
    expect(list.scrollLeft).toBe(400)
  })
})
