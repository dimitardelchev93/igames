import type { CSSProperties } from 'react'

import { FoundationGroup, type FoundationHeading, FoundationSection } from './FoundationSection'
import styles from './Foundations.module.scss'
import {
  colourTokens,
  gradientTokens,
  surfaceTokens,
  textOnSurfacePairs,
  typeSpecimens,
} from './foundationTokens'
import { TokenValue } from './TokenValue'

function SwatchList({ tokens }: { tokens: readonly string[] }) {
  return (
    <ul className={styles.swatches}>
      {tokens.map((token) => (
        <li key={token} className={styles.swatchItem}>
          <span
            aria-hidden="true"
            className={styles.swatch}
            style={{ '--sample': `var(${token})` } as CSSProperties}
          />
          <code>{token}</code>
          <span className={styles.value}>
            <TokenValue token={token} />
          </span>
        </li>
      ))}
    </ul>
  )
}

/**
 * Every colour, surface and gradient token, and the text colours on the
 * surfaces where the page puts them. All colour values live in one Sass
 * file, `sass/_colors.scss`.
 */
export function ColourFoundation({ id, title }: FoundationHeading) {
  return (
    <FoundationSection
      id={id}
      title={title}
      summary="Every colour comes from one palette in one Sass file. Each token names a meaning: a text, a line, a surface or a gradient. A swatch sits on the lighter page colour, with a frame, so a faint colour still shows."
    >
      <FoundationGroup title="Text on its surfaces">
        <ul className={styles.swatches}>
          {textOnSurfacePairs.map(({ text, surface }) => (
            <li key={`${text}-${surface}`} className={styles.swatchItem}>
              <p
                className={styles.pair}
                style={
                  {
                    '--sample-text': `var(${text})`,
                    '--sample-surface': `var(${surface})`,
                  } as CSSProperties
                }
              >
                {typeSpecimens.english}
              </p>
              <code>{text}</code>
              <code>{surface}</code>
            </li>
          ))}
        </ul>
      </FoundationGroup>
      <FoundationGroup title="Colours">
        <SwatchList tokens={colourTokens} />
      </FoundationGroup>
      <FoundationGroup title="Surfaces">
        <SwatchList tokens={surfaceTokens} />
      </FoundationGroup>
      <FoundationGroup title="Gradients">
        <SwatchList tokens={gradientTokens} />
      </FoundationGroup>
    </FoundationSection>
  )
}
