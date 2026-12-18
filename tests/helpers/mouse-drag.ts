import { expect, type Locator, type Page } from '@playwright/test'

export type Point = Readonly<{ x: number; y: number }>

/**
 * How a drag ends. `flick`: the pointer still moves fast at the release, so
 * the row coasts on. `rest`: the pointer stops for longer than the rail's
 * rest time before the release, so the release has no speed.
 */
export type DragRelease = 'flick' | 'rest'

/** Longer than the 40 ms after which a resting pointer has no speed at the release. */
const pointerRest = 150

export type Box = Readonly<{ x: number; y: number; width: number; height: number }>

export async function boxOf(element: Locator): Promise<Box> {
  const box = await element.boundingBox()
  if (!box) throw new Error('The element has no box')
  return box
}

export async function centreOf(element: Locator): Promise<Point> {
  const box = await boxOf(element)
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

/**
 * Holds the pointer still for a while in the page. The wait runs in the page,
 * so it measures the same clock as the pointer events.
 */
async function restPointer(page: Page) {
  await page.evaluate((time) => new Promise((resolve) => setTimeout(resolve, time)), pointerRest)
}

/**
 * Waits for the next animation frame of the page. A browser joins the pointer
 * moves of one frame into one event, so a drag moves once for each frame, as
 * a hand does.
 */
async function nextFrame(page: Page) {
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)))
}

/**
 * Drags with the main mouse button from `from` by `distance` CSS px sideways.
 * A `rest` drag moves with the real mouse. A `flick` presses the real mouse,
 * and the page then sends the moves and the release itself, 16 ms apart, so a
 * slow or busy browser cannot space them out and turn the flick into a slow
 * drag. The real release after that ends no gesture.
 */
export async function dragBy(
  page: Page,
  from: Point,
  distance: number,
  release: DragRelease,
): Promise<void> {
  await page.mouse.move(from.x, from.y)
  if (release === 'flick') {
    await flick(page, from, distance)
    return
  }
  await page.mouse.down()
  const steps = 12
  for (let step = 1; step <= steps; step += 1) {
    await page.mouse.move(from.x + (distance * step) / steps, from.y)
    await nextFrame(page)
  }
  await restPointer(page)
  await page.mouse.up()
}

async function flick(page: Page, from: Point, distance: number) {
  const pressed = page.evaluate(() =>
    new Promise<{ pointerId: number; target: EventTarget | null }>((resolve) => {
      window.addEventListener(
        'pointerdown',
        (event) => resolve({ pointerId: event.pointerId, target: event.target }),
        { capture: true, once: true },
      )
    }).then(({ pointerId }) => pointerId),
  )
  await page.mouse.down()
  const pointerId = await pressed
  await page.evaluate(
    async ({ pointerId, x, y, distance }) => {
      const target = document.elementFromPoint(x, y)
      if (!target) throw new Error('No element under the pointer')
      const send = (type: string, clientX: number, buttons: number) =>
        target.dispatchEvent(
          new PointerEvent(type, {
            pointerId,
            pointerType: 'mouse',
            isPrimary: true,
            clientX,
            clientY: y,
            button: type === 'pointerup' ? 0 : -1,
            buttons,
            bubbles: true,
            cancelable: true,
            composed: true,
          }),
        )
      const steps = 6
      for (let step = 1; step <= steps; step += 1) {
        await new Promise((resolve) => setTimeout(resolve, 16))
        send('pointermove', x + (distance * step) / steps, 1)
      }
      send('pointerup', x + distance, 0)
    },
    { pointerId, x: from.x, y: from.y, distance },
  )
  await page.mouse.up()
}

export async function scrollLeftOf(element: Locator): Promise<number> {
  return element.evaluate((node) => node.scrollLeft)
}

/**
 * The scroll position once the row rests after a drag: no coast or glide
 * runs, and two reads 100 ms apart give the same position.
 */
export async function restingScrollLeftOf(element: Locator): Promise<number> {
  let previous = Number.NaN
  await expect
    .poll(
      async () => {
        const { position, moving } = await element.evaluate((node) => ({
          position: node.scrollLeft,
          moving: node.hasAttribute('data-coasting'),
        }))
        const resting = !moving && position === previous
        previous = position
        return resting
      },
      { intervals: [100] },
    )
    .toBe(true)
  return previous
}
