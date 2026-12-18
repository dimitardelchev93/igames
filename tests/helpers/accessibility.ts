import AxeBuilder from '@axe-core/playwright'
import type { ElementHandle, FrameLocator, Locator, Page } from '@playwright/test'

export { knownNonTextContrastCases, type NonTextContrastCase } from './non-text-contrast'

/**
 * A text colour that the reference gives and that is below the contrast
 * target. The owner decided that such text stays as drawn. Each case is named
 * with its foreground colour and its measured contrast ratio.
 */
export type ContrastException = Readonly<{ name: string; foreground: string; ratio: number }>

/**
 * The known contrast cases. A section task adds its case when it builds the
 * text. A contrast violation outside this list fails the check.
 */
export const knownContrastExceptions: readonly ContrastException[] = [
  { name: 'footer licence text, white at 38% on the footer', foreground: '#776d81', ratio: 3.52 },
  {
    name: 'footer licence text, white at 38% on the footer backdrop of a page, on pixels',
    foreground: '#ffffff61',
    ratio: 3.54,
  },
  { name: 'providers eyebrow, brand violet on the panel', foreground: '#8a2be2', ratio: 3.08 },
  {
    name: 'providers eyebrow, brand violet on the violet glow of the panel, on pixels',
    foreground: '#8a2be2',
    ratio: 2.91,
  },
  {
    name: 'promotion eyebrow of the first and the third text panel, brand violet on the panel, on pixels',
    foreground: '#8a2be2',
    ratio: 3.11,
  },
  {
    name: 'promotion eyebrow of the second text panel, brand violet on the panel, on pixels',
    foreground: '#8a2be2',
    ratio: 2.84,
  },
]

const contrastRatioTolerance = 0.15

export const accessibilityRuleTags = [
  'wcag2a',
  'wcag2aa',
  'wcag21a',
  'wcag21aa',
  'wcag22a',
  'wcag22aa',
  'best-practice',
] as const

type ContrastData = Readonly<{ fgColor?: string; contrastRatio?: number }>

function isKnownContrastCase(
  data: ContrastData | undefined,
  exceptions: readonly ContrastException[],
): boolean {
  return exceptions.some(
    (exception) =>
      data?.fgColor?.toLowerCase() === exception.foreground.toLowerCase() &&
      data.contrastRatio !== undefined &&
      Math.abs(data.contrastRatio - exception.ratio) <= contrastRatioTolerance,
  )
}

type ContrastMeasurement = Readonly<{ foreground: string; ratio: number }>

const hiddenTextAttribute = 'data-contrast-measurement'

/**
 * The element of an axe target. A target inside a frame is a list: the
 * selector of each frame, then the selector of the element in the last frame.
 */
function locateTarget(page: Page, target: readonly string[]): Locator {
  const frames = target.slice(0, -1)
  const element = target.at(-1) ?? ''
  let scope: Page | FrameLocator = page
  for (const frame of frames) scope = scope.frameLocator(frame)
  return scope.locator(element).filter({ visible: true })
}

type TextArea = Readonly<{ left: number; top: number; right: number; bottom: number }>

/**
 * Measures text contrast where axe cannot find the background, such as on a
 * gradient or an image: it hides the text, takes a screenshot of the element
 * and returns the lowest ratio of the text colour against any background
 * pixel behind a line of its text. Each line box is rounded inward, so a
 * fractional position never reads a neighbour column; an element with no
 * text box, such as a form field, is measured on its whole box. A colour with
 * alpha is blended with each pixel first.
 */
async function measureContrastOnPixels(
  page: Page,
  element: ElementHandle<HTMLElement | SVGElement>,
  selector: string,
): Promise<ContrastMeasurement> {
  /**
   * One call hides the text, saves the scroll positions and scrolls the
   * element to the centre with no animation and no wait for stability, which
   * costs over a second per element in WebKit; the picture turns animations
   * off. The scroll can move a sideways rail, whose start control then covers
   * the next item, so each scroll position goes back after the picture, also
   * when a step fails.
   */
  const { foreground, scrollPositions, elementWidth, textAreas } = await element.evaluate(
    (target, attribute) => {
      const color = getComputedStyle(target).color
      target.setAttribute(attribute, '')
      const style = document.createElement('style')
      style.id = attribute
      style.textContent = `[${attribute}], [${attribute}] * { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; }`
      document.head.append(style)
      const ancestors: { left: number; top: number }[] = []
      for (let node = target.parentElement; node; node = node.parentElement) {
        ancestors.push({ left: node.scrollLeft, top: node.scrollTop })
      }
      const windowPosition = { left: window.scrollX, top: window.scrollY }
      target.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' })
      const elementBox = target.getBoundingClientRect()
      const lineBoxes: TextArea[] = []
      const range = document.createRange()
      const texts = document.createTreeWalker(target, NodeFilter.SHOW_TEXT)
      for (let text = texts.nextNode(); text; text = texts.nextNode()) {
        if (!text.textContent?.trim()) {
          continue
        }
        range.selectNodeContents(text)
        for (const line of range.getClientRects()) {
          if (line.width > 0 && line.height > 0) {
            lineBoxes.push({
              left: line.left - elementBox.left,
              top: line.top - elementBox.top,
              right: line.right - elementBox.left,
              bottom: line.bottom - elementBox.top,
            })
          }
        }
      }
      return {
        foreground: color,
        scrollPositions: { window: windowPosition, ancestors },
        elementWidth: elementBox.width,
        textAreas: lineBoxes,
      }
    },
    hiddenTextAttribute,
  )
  let screenshot: Buffer
  let clipWidth = 1
  let areas: TextArea[] = []
  try {
    const box = await element.boundingBox()
    if (!box) {
      throw new Error(`No box for the contrast measurement of ${selector}`)
    }
    const left = Math.ceil(box.x)
    const top = Math.ceil(box.y)
    clipWidth = Math.max(1, Math.floor(box.x + box.width) - left)
    const clipHeight = Math.max(1, Math.floor(box.y + box.height) - top)
    /**
     * The line boxes are relative to the element, in the units of its own
     * frame; the box of the element is in page units, so a scaled frame
     * scales the line boxes by the same factor.
     */
    const scale = elementWidth > 0 ? box.width / elementWidth : 1
    areas = textAreas
      .map((area) => ({
        left: Math.max(0, Math.ceil(box.x + area.left * scale - left)),
        top: Math.max(0, Math.ceil(box.y + area.top * scale - top)),
        right: Math.min(clipWidth, Math.floor(box.x + area.right * scale - left)),
        bottom: Math.min(clipHeight, Math.floor(box.y + area.bottom * scale - top)),
      }))
      .filter((area) => area.right > area.left && area.bottom > area.top)
    screenshot = await page.screenshot({
      animations: 'disabled',
      clip: { x: left, y: top, width: clipWidth, height: clipHeight },
    })
  } finally {
    await element.evaluate(
      (target, { attribute, scroll }) => {
        target.removeAttribute(attribute)
        document.getElementById(attribute)?.remove()
        let node = target.parentElement
        for (const { left, top } of scroll.ancestors) {
          node?.scrollTo({ left, top, behavior: 'instant' })
          node = node?.parentElement ?? null
        }
        window.scrollTo({ left: scroll.window.left, top: scroll.window.top, behavior: 'instant' })
      },
      { attribute: hiddenTextAttribute, scroll: scrollPositions },
    )
  }

  return page.evaluate(
    async ({ png, foreground, clipWidth, areas }) => {
      const [red = 0, green = 0, blue = 0, alpha = 1] = (foreground.match(/[\d.]+/g) ?? []).map(
        Number,
      )
      const image = new Image()
      image.src = `data:image/png;base64,${png}`
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = image.height
      const context = canvas.getContext('2d')
      if (!context) {
        throw new Error('No 2D canvas context for the contrast measurement')
      }
      context.drawImage(image, 0, 0)
      const pixels = context.getImageData(0, 0, image.width, image.height).data
      const channel = (value: number) => {
        const unit = value / 255
        return unit <= 0.04045 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4
      }
      const luminance = (r: number, g: number, b: number) =>
        0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
      const pixelsPerUnit = image.width / clipWidth
      const measuredAreas =
        areas.length > 0
          ? areas.map((area) => ({
              left: Math.ceil(area.left * pixelsPerUnit),
              top: Math.ceil(area.top * pixelsPerUnit),
              right: Math.min(image.width, Math.floor(area.right * pixelsPerUnit)),
              bottom: Math.min(image.height, Math.floor(area.bottom * pixelsPerUnit)),
            }))
          : [{ left: 0, top: 0, right: image.width, bottom: image.height }]
      const indexes: number[] = []
      for (const area of measuredAreas) {
        for (let row = area.top; row < area.bottom; row += 1) {
          for (let column = area.left; column < area.right; column += 1) {
            indexes.push((row * image.width + column) * 4)
          }
        }
      }
      let lowestRatio = Number.POSITIVE_INFINITY
      for (const index of indexes) {
        const backgroundRed = pixels[index] ?? 0
        const backgroundGreen = pixels[index + 1] ?? 0
        const backgroundBlue = pixels[index + 2] ?? 0
        const text = luminance(
          alpha * red + (1 - alpha) * backgroundRed,
          alpha * green + (1 - alpha) * backgroundGreen,
          alpha * blue + (1 - alpha) * backgroundBlue,
        )
        const background = luminance(backgroundRed, backgroundGreen, backgroundBlue)
        const ratio = (Math.max(text, background) + 0.05) / (Math.min(text, background) + 0.05)
        lowestRatio = Math.min(lowestRatio, ratio)
      }
      const hex = (value: number) => Math.round(value).toString(16).padStart(2, '0')
      return {
        foreground: `#${hex(red)}${hex(green)}${hex(blue)}${alpha < 1 ? hex(alpha * 255) : ''}`,
        ratio: Math.round(lowestRatio * 100) / 100,
      }
    },
    { png: screenshot.toString('base64'), foreground, clipWidth, areas },
  )
}

type ContrastNeedsReview = Readonly<{ target: readonly string[]; expectedRatio: number }>

/**
 * One share of the text measured on pixels: the targets whose place in the
 * axe list leaves `part` when divided by `parts`. The other rules report in
 * part 0 only, so the parts together report each fault once.
 */
export type PixelShare = Readonly<{ part: number; parts: number }>

/**
 * Runs the automated accessibility rules on the page, or on the part that
 * `include` selects less the parts that `exclude` selects, and returns one
 * line for each failing element. With `pixelShare`, it measures one share of
 * the text on pixels and fails at once when that share holds more than
 * `pixelTargetLimit` targets, so a grown page asks for one more part instead
 * of passing its time limit. Text that
 * axe cannot judge, because its background is a gradient or an image, is
 * measured on pixels; text that is not visible, such as an option of a
 * closed select, is not measured. Contrast failures in the exception list
 * are left out.
 */
export async function findAccessibilityViolations(
  page: Page,
  {
    include,
    exclude = [],
    exceptions = knownContrastExceptions,
    pixelShare = { part: 0, parts: 1 },
    pixelTargetLimit = Number.POSITIVE_INFINITY,
  }: {
    include?: string
    exclude?: readonly string[]
    exceptions?: readonly ContrastException[]
    pixelShare?: PixelShare
    pixelTargetLimit?: number
  } = {},
): Promise<string[]> {
  const builder = new AxeBuilder({ page }).withTags([...accessibilityRuleTags])
  if (include) {
    builder.include(include)
  }
  for (const selector of exclude) {
    builder.exclude(selector)
  }
  const results = await builder.analyze()
  const reportedViolations = pixelShare.part === 0 ? results.violations : []
  const failures = reportedViolations.flatMap((violation) =>
    violation.nodes
      .filter(
        (node) =>
          violation.id !== 'color-contrast' ||
          !isKnownContrastCase(node.any[0]?.data as ContrastData | undefined, exceptions),
      )
      .map((node) => {
        const contrast = node.any[0]?.data as ContrastData | undefined
        const measured =
          violation.id === 'color-contrast' && contrast?.fgColor && contrast.contrastRatio
            ? ` (foreground ${contrast.fgColor}, ratio ${contrast.contrastRatio})`
            : ''
        return `${violation.id} at ${node.target.join(' ')}: ${violation.help}${measured}`
      }),
  )

  const contrastToMeasure: ContrastNeedsReview[] = results.incomplete
    .filter((result) => result.id === 'color-contrast')
    .flatMap((result) =>
      result.nodes.map((node) => {
        const data = node.any[0]?.data as { expectedContrastRatio?: string } | undefined
        return {
          target: node.target.map(String),
          expectedRatio: Number.parseFloat(data?.expectedContrastRatio ?? '4.5'),
        }
      }),
    )
    .filter((_, index) => index % pixelShare.parts === pixelShare.part)
  if (contrastToMeasure.length > pixelTargetLimit) {
    return [
      ...failures,
      `${contrastToMeasure.length} text targets to measure on pixels, over the limit of ${pixelTargetLimit} for one check: give this check one more part`,
    ]
  }
  /**
   * Each element is taken once, before the first measurement scrolls the
   * page: an axe selector can hold a state attribute, such as the overflow
   * state of a rail, that a later scroll changes, so the selector may match
   * nothing when its turn comes.
   */
  const elementsToMeasure: (ContrastNeedsReview & {
    element: ElementHandle<HTMLElement | SVGElement>
  })[] = []
  for (const item of contrastToMeasure) {
    const located = locateTarget(page, item.target)
    if ((await located.count()) === 0) {
      continue
    }
    elementsToMeasure.push({ ...item, element: await located.first().elementHandle() })
  }
  for (const { target, expectedRatio, element } of elementsToMeasure) {
    const selector = target.join(' ')
    const measured = await measureContrastOnPixels(page, element, selector)
    await element.dispose()
    const isKnown = isKnownContrastCase(
      { fgColor: measured.foreground, contrastRatio: measured.ratio },
      exceptions,
    )
    if (measured.ratio < expectedRatio && !isKnown) {
      failures.push(
        `color-contrast at ${selector}: text on a gradient or image is below ${expectedRatio}:1 on its background pixels (foreground ${measured.foreground}, ratio ${measured.ratio})`,
      )
    }
  }
  return failures
}
