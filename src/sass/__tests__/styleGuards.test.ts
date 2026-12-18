/** @jest-environment node */
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

const sourceFolder = path.resolve(__dirname, '../..')
const colourFile = 'sass/_colors.scss'
const sharedSassFolder = 'sass/'
const galleryValuesFile = 'sass/_gallery.scss'
const galleryFolder = 'gallery/'

function listFiles(folder: string, extensions: readonly string[]): string[] {
  return readdirSync(path.join(sourceFolder, folder), { recursive: true, withFileTypes: true })
    .filter(
      (entry) => entry.isFile() && extensions.some((extension) => entry.name.endsWith(extension)),
    )
    .map((entry) => path.relative(sourceFolder, path.join(entry.parentPath, entry.name)))
    .filter((file) => !file.includes('__tests__'))
    .sort()
}

function withoutComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
}

type Declaration = Readonly<{ file: string; property: string; value: string }>

function readDeclarations(file: string): Declaration[] {
  const source = withoutComments(readFileSync(path.join(sourceFolder, file), 'utf8'))
  return [...source.matchAll(/(?:^|[;{}\s])([a-z-]+)\s*:\s*([^;{}]+);/g)].map(
    ([, property = '', value = '']) => ({ file, property, value: value.trim() }),
  )
}

/**
 * The stylesheets of parts: the primitives, the features and the gallery.
 * The shared Sass folder holds the names, the gallery value file too.
 */
const partStylesheets = [
  ...listFiles('components', ['.scss']),
  ...listFiles('features', ['.scss']),
  ...listFiles('gallery', ['.scss']),
]

const partDeclarations = partStylesheets.flatMap(readDeclarations)

const lengthLiteral = /(?<![\w$.-])-?\d*\.?\d+(px|rem|em)\b/

/**
 * A value made only of names: tokens, Sass names of the gallery value file,
 * keywords, percentages, unitless factors and the functions around them.
 * A literal length other than 0 is the one thing it may not hold.
 */
function holdsLengthLiteral(value: string): boolean {
  return lengthLiteral.test(value.replace(/var\(--[\w-]+/g, 'var('))
}

describe('style guards', () => {
  it('finds the stylesheets of parts', () => {
    expect(partStylesheets).toEqual(
      expect.arrayContaining([
        'components/ui/Button.module.scss',
        'components/ui/Divider.module.scss',
        'components/layout/PageHeading.module.scss',
        'gallery/foundations/Foundations.module.scss',
      ]),
    )
  })

  /**
   * The gallery value file is in the shared Sass folder with the other
   * partials, but its values are for the gallery only. A stylesheet outside
   * the gallery folder that loads it would put gallery values on the page.
   */
  it('lets only gallery stylesheets load the gallery value file', () => {
    const loadsGalleryValues = /@(?:use|forward|import)\s+['"][^'"]*\bgallery(?:\.scss)?['"]/
    const stylesheets = listFiles('.', ['.scss']).filter((file) => file !== galleryValuesFile)
    const galleryUsers = stylesheets.filter((file) =>
      loadsGalleryValues.test(withoutComments(readFileSync(path.join(sourceFolder, file), 'utf8'))),
    )

    expect(galleryUsers.length).toBeGreaterThan(10)
    expect(galleryUsers.filter((file) => !file.startsWith(galleryFolder))).toEqual([])
  })

  it('lets text in parts come only from named type styles and font tokens', () => {
    const textDeclarations = partDeclarations.filter(({ property }) =>
      ['font', 'font-family', 'font-size', 'line-height', 'letter-spacing', 'font-weight'].includes(
        property,
      ),
    )
    const literals = textDeclarations.filter(
      ({ property, value }) =>
        !(
          (property === 'font-family' && /^var\(--font-family-[\w#{}$-]+\)$/.test(value)) ||
          (property === 'font-weight' && /^var\(--font-weight-[\w#{}$-]+\)$/.test(value))
        ),
    )

    expect(literals).toEqual([])
  })

  it('lets spacing, radius, line widths and shadows in parts come only from names', () => {
    const measuredProperty =
      /^(margin|padding|gap|row-gap|column-gap|inset|top|right|bottom|left|border-radius|border|outline|outline-width|outline-offset|box-shadow|text-shadow)(-[a-z-]+)?$/
    const literals = partDeclarations.filter(
      ({ property, value }) => measuredProperty.test(property) && holdsLengthLiteral(value),
    )

    expect(literals).toEqual([])
  })

  it('keeps Sass values of lengths and colours out of the stylesheets of parts', () => {
    const sassValues = partStylesheets.flatMap((file) =>
      [
        ...withoutComments(readFileSync(path.join(sourceFolder, file), 'utf8')).matchAll(
          /^\s*(\$[\w-]+)\s*:\s*([^;]+);/gm,
        ),
      ]
        .filter(([, , value = '']) => lengthLiteral.test(value) || /#[\da-f]{3,8}\b/i.test(value))
        .map(([, name]) => `${file}: ${name}`),
    )

    expect(sassValues).toEqual([])
  })

  /**
   * The root layout holds the browser theme colour, the one colour value
   * outside the colour file. The gallery layout and the global not-found page
   * export the same viewport from it.
   */
  const themeColourFile = 'app/[lang]/layout.tsx'

  it('keeps every colour value in the colour file', () => {
    const colourLiteral = /#[\da-f]{3,8}\b(?![\w-])|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/i
    const files = [
      ...listFiles('.', ['.scss', '.css']),
      ...listFiles('.', ['.ts', '.tsx']).filter((file) => file !== themeColourFile),
    ].filter((file) => file !== colourFile)
    const filesWithColours = files.filter((file) =>
      colourLiteral.test(withoutComments(readFileSync(path.join(sourceFolder, file), 'utf8'))),
    )

    expect(filesWithColours).toEqual([])
  })

  it('gives the browser theme colour the ink of the palette', () => {
    const layout = readFileSync(path.join(sourceFolder, themeColourFile), 'utf8')
    const palette = readFileSync(path.join(sourceFolder, colourFile), 'utf8')
    const themeColour = /themeColor:\s*'(#[\da-f]{6})'/i.exec(layout)?.[1]
    const ink = /^\s*ink:\s*(#[\da-f]{6}),/im.exec(palette)?.[1]

    expect(themeColour).toBeDefined()
    expect(themeColour).toBe(ink)
    expect(layout.match(/#[\da-f]{3,8}\b/gi)).toEqual([themeColour])
  })

  it('keeps the shared Sass folder free of colour values outside the colour file', () => {
    const sharedFiles = listFiles(sharedSassFolder, ['.scss']).filter((file) => file !== colourFile)

    expect(sharedFiles.length).toBeGreaterThan(5)
    expect(
      sharedFiles.filter((file) =>
        /#[\da-f]{3,8}\b|\brgba?\(/i.test(
          withoutComments(readFileSync(path.join(sourceFolder, file), 'utf8')),
        ),
      ),
    ).toEqual([])
  })
})
