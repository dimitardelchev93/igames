import { expect, test, type Page } from '@playwright/test'

import { gallerySection, openGallery } from '../../helpers/gallery'
import { setWindowWidth } from '../../helpers/layout'

type LoadedFace = Readonly<{
  family: string
  weights: readonly [number, number]
  ranges: readonly [number, number][]
}>

/**
 * The family and weight of each named text style with the full header,
 * written by hand from the reference.
 */
const typeStyleFaces: Readonly<Record<string, readonly [string, number]>> = {
  'page-heading': ['Archivo', 900],
  action: ['Inter', 700],
  'action-small': ['Inter', 700],
  navigation: ['Inter', 500],
  chip: ['Inter', 700],
  'chip-selected': ['Poppins', 700],
  avatar: ['Inter', 700],
  badge: ['Inter', 900],
  'label-caps': ['Inter', 700],
  'level-value': ['Inter', 700],
  meter: ['Inter', 400],
  'promotion-label': ['Archivo', 900],
  'promotion-hero-title': ['Archivo Black', 400],
  'promotion-title': ['Archivo Black', 400],
  'promotion-body': ['Inter', 400],
  'reward-value': ['Cousine', 700],
  'reward-label': ['Cousine', 700],
  body: ['Poppins', 400],
  'filter-option': ['Poppins', 500],
  'promotion-details': ['Poppins', 400],
  article: ['Poppins', 400],
  'article-intro': ['Inter', 400],
  'article-heading': ['Poppins', 900],
  'article-card-title': ['Poppins', 800],
  'result-count': ['Poppins', 400],
  'footer-heading': ['Poppins', 800],
  'footer-link': ['Poppins', 400],
  'footer-intro': ['Poppins', 400],
  'footer-option': ['Poppins', 700],
  'footer-mark': ['Poppins', 800],
  'providers-eyebrow': ['Poppins', 800],
  'providers-title': ['Poppins', 900],
  'fine-print': ['Poppins', 400],
  licence: ['Poppins', 400],
  'dialog-title': ['Poppins', 700],
}

const finnishCharacters = ['ä', 'ö', 'å', 'Ä', 'Ö', 'Å', 'ç', '©', '·'] as const

/**
 * The web font faces that the browser loaded, with their lowest and highest
 * weight and the code point ranges that each one covers. A face of a variable
 * font has a weight range, such as "400 900"; one number is both ends.
 */
async function readLoadedFaces(page: Page): Promise<LoadedFace[]> {
  await page.evaluate(() => document.fonts.ready)
  return page.evaluate(() =>
    [...document.fonts]
      .filter((face) => face.status === 'loaded')
      .map((face) => ({
        family: face.family.replace(/^["']|["']$/g, ''),
        weights: ((): [number, number] => {
          const [lowest = 0, highest = lowest] = face.weight
            .trim()
            .split(/\s+/)
            .map((weight) => Number.parseInt(weight, 10))
          return [lowest, highest]
        })(),
        ranges: face.unicodeRange.split(',').map((range) => {
          const [start = '0', end = start] = range.trim().replace(/^U\+/i, '').split('-')
          return [Number.parseInt(start, 16), Number.parseInt(end, 16)] as [number, number]
        }),
      })),
  )
}

/**
 * Whether a loaded face draws a family at a weight: the family is the same
 * and the weight is inside the face's weight range.
 */
function drawsFace(face: LoadedFace, family: string, weight: number): boolean {
  return face.family === family && weight >= face.weights[0] && weight <= face.weights[1]
}

test.describe('Gallery foundations', () => {
  test('draws each named text style in its own loaded family and weight', async ({ page }) => {
    await openGallery(page)
    await setWindowWidth(page, 1600)
    const section = gallerySection(page, 'Type')
    await section.scrollIntoViewIfNeeded()
    const drawn = await section.locator('[data-type-style]').evaluateAll((rows) =>
      rows.map((row) => {
        const sample = row.querySelector('p')
        const style = sample ? getComputedStyle(sample) : null
        return {
          name: row.getAttribute('data-type-style') ?? '',
          family: (style?.fontFamily.split(',')[0] ?? '').trim().replace(/^["']|["']$/g, ''),
          weight: Number(style?.fontWeight),
          synthesis: style?.fontSynthesis ?? '',
        }
      }),
    )
    const faces = await readLoadedFaces(page)

    expect(drawn.map(({ name }) => name)).toEqual(Object.keys(typeStyleFaces))
    for (const { name, family, weight, synthesis } of drawn) {
      expect([name, family, weight]).toEqual([name, ...(typeStyleFaces[name] ?? [])])
      expect(synthesis).toBe('none')
      expect(
        faces.some((face) => drawsFace(face, family, weight)),
        `${name}: ${weight} ${family} is loaded`,
      ).toBe(true)
    }
  })

  test('loads a face for each Finnish character in each family', async ({ page }) => {
    await openGallery(page)
    await gallerySection(page, 'Type').scrollIntoViewIfNeeded()
    const faces = await readLoadedFaces(page)
    const usedFaces = new Map(
      Object.values(typeStyleFaces).map(([family, weight]) => [
        `${family} ${weight}`,
        { family, weight },
      ]),
    )
    const missing = [...usedFaces].flatMap(([usedFace, { family, weight }]) => {
      const covering = faces.filter((face) => drawsFace(face, family, weight))
      return finnishCharacters
        .filter((character) => {
          const codePoint = character.codePointAt(0) ?? 0
          return !covering.some((face) =>
            face.ranges.some(([start, end]) => codePoint >= start && codePoint <= end),
          )
        })
        .map((character) => `${usedFace}: ${character}`)
    })

    expect(missing).toEqual([])
    await expect(
      gallerySection(page, 'Type').getByText('Kätevät pöytäpelit · Åland · Façade ©').first(),
    ).toBeVisible()
  })

  test('shows the value of each token after the page loads', async ({ page }) => {
    await openGallery(page)
    const spacing = gallerySection(page, 'Spacing')
    const chipGapRow = spacing.getByRole('listitem').filter({ hasText: '--space-chip-gap' })

    await expect(chipGapRow.getByText('6.72px', { exact: true })).toBeVisible()
    await expect(
      gallerySection(page, 'Colours')
        .getByRole('listitem')
        .filter({ hasText: '--color-brand-violet' })
        .getByText('#8a2be2', { exact: true }),
    ).toBeVisible()
  })

  test('draws each icon file, with its name, and loads every layer', async ({ page }) => {
    await openGallery(page)
    const icons = gallerySection(page, 'Icons')
    await icons.scrollIntoViewIfNeeded()
    const layers = await icons.locator('img').evaluateAll((images) =>
      images.map((image) => ({
        file: (image as HTMLImageElement).src,
        loaded:
          (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0,
        hidden: image.closest('[aria-hidden="true"]') !== null,
      })),
    )

    expect(new Set(layers.map(({ file }) => file)).size).toBe(38)
    expect(layers.filter(({ loaded, hidden }) => !loaded || !hidden)).toEqual([])
    await expect(icons.getByText('starLarge', { exact: true })).toBeVisible()
  })
})
