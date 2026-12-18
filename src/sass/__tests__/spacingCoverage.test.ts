/** @jest-environment node */
import { readRootTokens, resolvePixels } from './cssTokens'

type ReferenceSpacing = Readonly<{
  value: number
  /**
   * Each way the page writes the value: one or more tokens that add up to
   * it. A padding next to a 1 px border is the scale step plus the line.
   */
  names: readonly (readonly string[])[]
}>

const layoutTask = 'layout task'

/**
 * Every spacing value of the reference, in px, written by hand, with the
 * names that give it. The values of the page layout are named by the layout
 * task and are marked so.
 */
const referenceSpacing: readonly (
  ReferenceSpacing | Readonly<{ value: number; names: typeof layoutTask }>
)[] = [
  { value: 1.235, names: [['--stroke-promotion']] },
  { value: 1.6, names: [['--space-rail-inset']] },
  { value: 2.23, names: [['--space-tile-art-inset']] },
  { value: 2, names: [['--space-icon-nudge'], ['--space-results-block']] },
  { value: 3, names: [['--space-reward-text-gap']] },
  { value: 3.2, names: [['--space-provider-rail-inset-start']] },
  { value: 4, names: [['--space-xs']] },
  { value: 5, names: [['--space-xs', '--stroke-standard'], ['--space-results-inline']] },
  { value: 5.6, names: [['--space-providers-title-gap']] },
  { value: 6, names: [['--space-navigation-dot-gap']] },
  { value: 6.176, names: [['--space-promotion-heading-gap']] },
  { value: 6.4, names: [['--space-heading-icon-gap']] },
  { value: 6.6, names: [['--space-mark-block']] },
  { value: 6.72, names: [['--space-chip-gap']] },
  { value: 7, names: [['--space-reward-gap'], ['--space-article-shadow']] },
  { value: 7.4, names: [['--space-level-row-block']] },
  { value: 8, names: [['--space-sm']] },
  { value: 8.8, names: [['--space-header-action-gap']] },
  {
    value: 9,
    names: [['--space-sm', '--stroke-standard'], ['--space-promotion-title-inline-end']],
  },
  { value: 9.6, names: [['--space-footer-heading-gap']] },
  { value: 9.8, names: [['--space-mark-inline']] },
  {
    value: 10,
    names: [
      ['--space-reward-inline-end'],
      ['--space-providers-panel-gap'],
      ['--space-provider-mark-block'],
      ['--space-games-heading-inset'],
    ],
  },
  { value: 10.4, names: [['--space-option-gap'], ['--space-grid-row-trail']] },
  { value: 11.2, names: [['--space-footer-stack']] },
  { value: 12, names: [['--space-md']] },
  { value: 12.8, names: [['--space-grid-column-gap']] },
  { value: 13, names: [['--space-md', '--stroke-standard']] },
  { value: 13.6, names: [['--space-providers-star-gap']] },
  { value: 14, names: [['--space-provider-mark-inline']] },
  {
    value: 14.4,
    names: [
      ['--space-grid-row-gap'],
      ['--space-provider-rail-gap'],
      ['--space-provider-rail-inset-end'],
    ],
  },
  { value: 15.4, names: layoutTask },
  { value: 16, names: [['--space-lg']] },
  { value: 17, names: [['--space-lg', '--stroke-standard']] },
  { value: 18.4, names: [['--space-footer-marks-offset']] },
  { value: 20, names: [['--space-xl']] },
  { value: 21, names: [['--space-providers-stack']] },
  { value: 24, names: [['--space-2xl']] },
  { value: 25, names: [['--space-2xl', '--stroke-standard']] },
  { value: 26, names: layoutTask },
  { value: 27, names: [['--space-article-stack']] },
  { value: 32, names: [['--space-3xl']] },
  { value: 33, names: [['--space-3xl', '--stroke-standard']] },
  { value: 33.235, names: [['--space-3xl', '--stroke-promotion']] },
  { value: 40, names: [['--space-4xl']] },
  { value: 48, names: [['--space-5xl']] },
  { value: 56, names: layoutTask },
  { value: 64, names: [['--space-6xl']] },
  { value: 120, names: layoutTask },
  { value: 160, names: layoutTask },
]

/**
 * A spacing token that is no reference value of its own, with the reason.
 */
const spacingTokensWithoutReferenceValue = {
  '--space-badge-inset-block': 'the badge offset above its button, -6 px, from the box positions',
  '--space-badge-inset-inline':
    'the badge offset from the start of its button, from the box positions',
  '--space-icon-baseline': 'the error icon to the first text line, 0.1em',
  '--space-header-strip-overlap':
    'the phone level strip over the navigation row: the strip starts at 75 px in the 92 px row, from the box positions',
  '--space-providers-panel-block-start':
    'the providers panel padding, fluid from 20 px on a phone to --space-3xl at 1600 px',
  '--space-providers-panel-block-end':
    'the providers panel padding, fluid from 16 px on a phone to 25 px at 1600 px',
  '--space-providers-panel-inline-start':
    'the providers panel padding, fluid from 16 px on a phone to --space-5xl at 1600 px',
  '--space-article-dots-gap':
    'the reference gap from the article cards to their visible dots, 26.95 px, less the 7 px shadow room of the rail',
  '--space-article-padding-block-end':
    'the reference space from the visible article dots to the end of the article region, 25.05 px',
  '--space-providers-panel-inline-end':
    'the providers panel padding, fluid from 16 px on a phone to 43 px at 1600 px: 32 px of padding and the 11 px that the 1187 px content column of the reference leaves free',
  '--space-promotion-details-end':
    'the space below the content of a promotion page on one column, a project decision',
  '--space-promotion-details-end-wide':
    'the space below the content of a promotion page on two columns, a project decision',
  '--space-promotion-art-overhang':
    'how far a narrow promotion panel may crop its art past the end edge, a project decision',
  '--space-footer-row-gap':
    'the space between the rows of footer columns, which the reference does not draw: fluid from --space-3xl on a phone to --space-5xl at 1600 px',
} as const

describe('spacing coverage', () => {
  const tokens = readRootTokens()

  it('lists 49 reference values', () => {
    expect(referenceSpacing).toHaveLength(49)
    expect(new Set(referenceSpacing.map(({ value }) => value)).size).toBe(49)
  })

  it.each(
    referenceSpacing.filter((entry): entry is ReferenceSpacing => entry.names !== layoutTask),
  )('gives $value px a name', ({ value, names }) => {
    for (const sum of names) {
      const total = sum.reduce((pixels, name) => pixels + resolvePixels(`var(${name})`, tokens), 0)
      expect(total).toBeCloseTo(value, 2)
    }
  })

  it('uses every spacing token in the table or gives the reason', () => {
    const named = new Set(
      referenceSpacing.flatMap(({ names }) => (names === layoutTask ? [] : names.flat())),
    )
    const unexplained = [...tokens.keys()]
      .filter((name) => name.startsWith('--space-'))
      .filter((name) => !named.has(name) && !(name in spacingTokensWithoutReferenceValue))

    expect(unexplained).toEqual([])
  })
})
