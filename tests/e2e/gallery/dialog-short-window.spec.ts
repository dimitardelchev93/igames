import { expect, test, type Locator, type Page } from '@playwright/test'

import { gallerySection, openGallery } from '../../helpers/gallery'
import { setWindowSize } from '../../helpers/layout'
import { fullRunTag, ownViewportTag } from '../../helpers/tags'
import { setRootFontSize } from '../../helpers/text-size'

type WindowCase = Readonly<{
  name: string
  width: number
  height: number
  rootFontSize?: '200%'
}>

/**
 * Short windows with the root text at 200%, as a larger default font size
 * in the browser settings gives: a phone on its side, a phone with its
 * keyboard open and a narrow window.
 */
const largeTextWindows = [
  { name: 'short landscape', width: 568, height: 280, rootFontSize: '200%' },
  { name: 'phone with its keyboard open', width: 402, height: 300, rootFontSize: '200%' },
  { name: 'phone on its side', width: 874, height: 402, rootFontSize: '200%' },
  { name: 'narrow portrait', width: 280, height: 568, rootFontSize: '200%' },
] as const satisfies readonly WindowCase[]

/**
 * Browser zoom is a separate case: at zoom z a window shows width / z by
 * height / z CSS px with the default text size, and each CSS px covers z
 * device px. A 1280 x 720 window at 200%, 300% and 400%, and a phone on its
 * side at 200%.
 */
const zoomedWindows = [
  { name: '1280 x 720 at 200% zoom', width: 640, height: 360 },
  { name: '1280 x 720 at 300% zoom', width: 427, height: 240 },
  { name: '1280 x 720 at 400% zoom', width: 320, height: 180 },
  { name: '874 x 402 at 200% zoom', width: 437, height: 201 },
] as const satisfies readonly WindowCase[]

const shortWindows = [...largeTextWindows, ...zoomedWindows] as const

type WindowName = (typeof shortWindows)[number]['name']

/**
 * `criticalWindows` names the windows that the critical set runs for this
 * placement: one with large text and one with zoom. Together the placements
 * cover each window at least one time. The full set runs each placement in
 * each window.
 */
type SignInCase = Readonly<{
  opener: string
  title: string
  close: string
  fields: readonly string[]
  action: string
  criticalWindows: readonly [WindowName, WindowName]
}>

const englishCase = {
  title: 'Sign in to save Rainbow Jackpots Power Lines',
  close: 'Close',
  fields: ['Alias', 'Password'],
  action: 'Log in',
} as const

const signInCases: readonly SignInCase[] = [
  {
    opener: 'Sign in: centre',
    ...englishCase,
    criticalWindows: ['short landscape', '1280 x 720 at 200% zoom'],
  },
  {
    opener: 'Sign in: drawer',
    ...englishCase,
    criticalWindows: ['phone with its keyboard open', '1280 x 720 at 300% zoom'],
  },
  {
    opener: 'Sign in: sheet-then-drawer',
    ...englishCase,
    criticalWindows: ['phone on its side', '874 x 402 at 200% zoom'],
  },
  {
    opener: 'Sign in: screen-then-drawer',
    ...englishCase,
    criticalWindows: ['narrow portrait', '1280 x 720 at 400% zoom'],
  },
  {
    opener: 'Kirjaudu: keskellä',
    title: 'Kirjaudu sisään tallentaaksesi pelin Rainbow Jackpots Power Lines',
    close: 'Sulje ikkuna',
    fields: ['Käyttäjätunnus', 'Salasana'],
    action: 'Kirjaudu sisään',
    criticalWindows: ['phone with its keyboard open', '1280 x 720 at 400% zoom'],
  },
]

function describeWindow({ name, width, height, rootFontSize }: WindowCase): string {
  return `${name} (${width} x ${height}${rootFontSize ? `, text at ${rootFontSize}` : ''})`
}

async function openGalleryInWindow(page: Page, { width, height, rootFontSize }: WindowCase) {
  await setWindowSize(page, width, height)
  await openGallery(page)
  if (rootFontSize) {
    await setRootFontSize(page, rootFontSize)
  }
}

const wheelStep = 120
const wheelStepLimit = 40

/**
 * The least share of a control that its scrolling area can show at once. A
 * title taller than the area is reachable part by part; a control in a sliver
 * of an area is not.
 */
const leastPossibleShare = 0.5

type Sight = Readonly<{
  /** The share of the control in sight now. */
  share: number
  /** The largest share that the clipping areas around it can show at once. */
  possibleShare: number
  /** How far to scroll, in px, to bring it into sight: below 0 is up. */
  distance: number
  /** The middle of the nearest area that scrolls it, or of the dialog. */
  swipePoint: Readonly<{ x: number; y: number }>
}>

/**
 * Where a control is against the window and against each ancestor that clips
 * its overflow, and where a swipe moves it.
 */
async function readSight(control: Locator): Promise<Sight> {
  return control.evaluate((element) => {
    const box = element.getBoundingClientRect()
    let top = 0
    let bottom = window.innerHeight
    let left = 0
    let right = window.innerWidth
    let swipeArea: Element | null = null
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
      const style = getComputedStyle(parent)
      if (style.overflowX === 'visible' && style.overflowY === 'visible') {
        continue
      }
      const clip = parent.getBoundingClientRect()
      top = Math.max(top, clip.top)
      bottom = Math.min(bottom, clip.bottom)
      left = Math.max(left, clip.left)
      right = Math.min(right, clip.right)
      const scrolls = style.overflowY === 'auto' || style.overflowY === 'scroll'
      if (!swipeArea && scrolls && parent.scrollHeight > parent.clientHeight) {
        swipeArea = parent
      }
    }
    const visibleHeight = Math.max(0, Math.min(bottom, box.bottom) - Math.max(top, box.top))
    const visibleWidth = Math.max(0, Math.min(right, box.right) - Math.max(left, box.left))
    const area = box.width * box.height
    const distance =
      box.top < top
        ? box.top - top
        : box.bottom > bottom
          ? Math.min(box.bottom - bottom, box.top - top)
          : 0
    const swipeBox = (swipeArea ?? element.closest('dialog') ?? element).getBoundingClientRect()
    return {
      share: area === 0 ? 0 : (visibleHeight * visibleWidth) / area,
      possibleShare: box.height === 0 ? 0 : Math.min(1, Math.max(0, bottom - top) / box.height),
      distance,
      swipePoint: {
        x: swipeBox.left + swipeBox.width / 2,
        y: (Math.max(swipeBox.top, 0) + Math.min(swipeBox.bottom, window.innerHeight)) / 2,
      },
    }
  })
}

function isInSight({ share, possibleShare }: Sight): boolean {
  return share >= possibleShare - 0.01
}

function expectInSight(sight: Sight, name: string) {
  expect(sight.possibleShare, `the area around ${name} can show it`).toBeGreaterThanOrEqual(
    leastPossibleShare,
  )
  expect(sight.share, `${name} is in sight`).toBeGreaterThanOrEqual(sight.possibleShare - 0.01)
}

/**
 * Scrolls with the wheel over the area that holds the control, as a touch
 * swipe does, until as much of it as fits is in sight. A control that a
 * clipped area hides stays out of sight, because the wheel moves only what
 * the user can scroll.
 */
/**
 * Waits until the control stops moving: the wheel does not wait for the
 * scroll to end, and a reading in the middle of it overshoots.
 */
async function waitUntilStill(control: Locator) {
  let previous: number | undefined
  await expect
    .poll(
      async () => {
        const current = (await control.boundingBox())?.y
        const isStill = current === previous
        previous = current
        return isStill
      },
      { intervals: [50], timeout: 2000 },
    )
    .toBe(true)
}

async function scrollIntoSightByWheel(page: Page, control: Locator) {
  for (let step = 0; step < wheelStepLimit; step += 1) {
    const sight = await readSight(control)
    if (isInSight(sight)) {
      return
    }
    const delta =
      Math.sign(sight.distance) * Math.min(Math.ceil(Math.abs(sight.distance)), wheelStep)
    await page.mouse.move(sight.swipePoint.x, sight.swipePoint.y)
    await page.mouse.wheel(0, delta)
    await waitUntilStill(control)
  }
}

async function openSignIn(page: Page, signIn: SignInCase): Promise<Locator> {
  await gallerySection(page, 'Dialog').getByRole('button', { name: signIn.opener }).click()
  const dialog = page.getByRole('dialog', { name: signIn.title })
  await expect(dialog).toBeVisible()
  return dialog
}

type NamedControl = Readonly<{ name: string; control: Locator }>

/**
 * The title, the close button, each field and the action, from the top of
 * the dialog down.
 */
function readControls(dialog: Locator, signIn: SignInCase): NamedControl[] {
  return [
    { name: 'the title', control: dialog.getByRole('heading', { name: signIn.title }) },
    { name: 'the close button', control: dialog.getByRole('button', { name: signIn.close }) },
    ...signIn.fields.map((field) => ({
      name: `the field ${field}`,
      control: dialog.getByLabel(field, { exact: true }),
    })),
    { name: 'the action', control: dialog.getByRole('button', { name: signIn.action }) },
  ]
}

async function expectReachableByWheel(page: Page, dialog: Locator, signIn: SignInCase) {
  for (const { name, control } of readControls(dialog, signIn)) {
    await scrollIntoSightByWheel(page, control)
    expectInSight(await readSight(control), name)
  }
}

const tabStepLimit = 12

/**
 * Tab and Shift+Tab each go once round the dialog from the close button.
 * The close button takes focus again first, as after a click, because a
 * second focus call on a focused element does not scroll. Each control that
 * gets focus is in sight, and each named control gets focus.
 */
async function expectReachableByKeyboard(page: Page, dialog: Locator, signIn: SignInCase) {
  const named = readControls(dialog, signIn).slice(1)
  for (const [index, { control }] of named.entries()) {
    await control.evaluate((element, mark) => {
      element.setAttribute('data-reach-mark', mark)
    }, String(index))
  }
  const close = named[0]!.control
  for (const key of ['Tab', 'Shift+Tab']) {
    await close.evaluate((element) => {
      element.blur()
      element.focus()
    })
    const reached = new Set<number>()
    for (let step = 0; step < tabStepLimit; step += 1) {
      const focused = page.locator(':focus')
      const { mark, focusedName } = await focused.evaluate((element) => ({
        mark: element.getAttribute('data-reach-mark'),
        focusedName:
          element.getAttribute('aria-label') ??
          element.getAttribute('name') ??
          element.textContent?.slice(0, 30) ??
          element.tagName,
      }))
      if (step > 0 && mark === '0') {
        break
      }
      expectInSight(await readSight(focused), `${focusedName}, focused with ${key},`)
      if (mark !== null) {
        reached.add(Number(mark))
      }
      await page.keyboard.press(key)
    }
    expect(
      named.filter((_, index) => !reached.has(index)).map(({ name }) => name),
      `controls that ${key} does not reach`,
    ).toEqual([])
  }
}

/**
 * Declares the test of one placement in one window: the dialog fits in the
 * window, each control is reachable by wheel and by keyboard, and Escape
 * gives focus back to the opener.
 */
function testEachControlIsReachable(signIn: SignInCase, windowCase: WindowCase) {
  test(`${signIn.opener}, ${describeWindow(windowCase)}: each control is reachable by scrolling and by keyboard`, async ({
    page,
  }) => {
    await openGalleryInWindow(page, windowCase)
    const dialog = await openSignIn(page, signIn)
    const box = await dialog.boundingBox()
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(windowCase.height + 0.5)

    await expectReachableByWheel(page, dialog, signIn)
    await expectReachableByKeyboard(page, dialog, signIn)

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(
      gallerySection(page, 'Dialog').getByRole('button', { name: signIn.opener }),
    ).toBeFocused()
  })
}

function isCriticalWindow(signIn: SignInCase, { name }: WindowCase): boolean {
  return signIn.criticalWindows.some((criticalName) => criticalName === name)
}

test.describe('Dialog in a short window with large text or zoom', { tag: [ownViewportTag] }, () => {
  for (const signIn of signInCases) {
    for (const windowCase of shortWindows.filter((window) => isCriticalWindow(signIn, window))) {
      testEachControlIsReachable(signIn, windowCase)
    }
  }

  test.describe('in each other window', { tag: [fullRunTag] }, () => {
    for (const signIn of signInCases) {
      for (const windowCase of shortWindows.filter((window) => !isCriticalWindow(signIn, window))) {
        testEachControlIsReachable(signIn, windowCase)
      }
    }
  })

  /**
   * A turn can change between the pinned view and the whole-dialog scroll.
   * The field that has focus stays in sight through that change.
   */
  test('keeps each control reachable when the phone turns while the dialog is open', async ({
    page,
  }) => {
    test.slow(true, 'It checks three windows by wheel and by keyboard in one page.')
    const signIn = signInCases[0]!
    await openGallery(page)
    await setRootFontSize(page, '200%')
    await setWindowSize(page, 402, 874)
    const dialog = await openSignIn(page, signIn)
    const password = dialog.getByLabel('Password', { exact: true })
    for (const [width, height] of [
      [874, 402],
      [402, 874],
      [568, 280],
    ] as const) {
      await password.focus()
      await setWindowSize(page, width, height)
      await expect
        .poll(async () => isInSight(await readSight(password)), {
          message: `the focused field Password stays in sight at ${width} x ${height}`,
          timeout: 2000,
        })
        .toBe(true)
      await expectReachableByWheel(page, dialog, signIn)
      await expectReachableByKeyboard(page, dialog, signIn)
    }
    await expect(page.locator('html')).toHaveAttribute('data-scroll-locked')
  })

  test('keeps the title, the close button and the action in sight while the view scrolls at the default text size', async ({
    page,
  }) => {
    const signIn = signInCases[0]!
    await openGallery(page)
    await setWindowSize(page, 568, 280)
    const dialog = await openSignIn(page, signIn)

    const password = dialog.getByLabel('Password', { exact: true })
    await password.focus()
    await expect(password).toBeFocused()
    expectInSight(await readSight(password), 'the field Password')

    for (const { name, control } of readControls(dialog, signIn).filter(({ name }) =>
      ['the title', 'the close button', 'the action'].includes(name),
    )) {
      expectInSight(await readSight(control), name)
    }
  })
})
