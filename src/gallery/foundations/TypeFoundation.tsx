import { joinClassNames } from '@/utils/classNames'

import { ComputedTypeValues } from './ComputedTypeValues'
import { FoundationGroup, type FoundationHeading, FoundationSection } from './FoundationSection'
import styles from './Foundations.module.scss'
import {
  fontFamilyTokens,
  fontWeightTokens,
  typeSpecimens,
  typeStyleNames,
} from './foundationTokens'
import { TokenValue } from './TokenValue'

function tokenSuffix(token: string, prefix: string): string {
  return token.slice(prefix.length)
}

/**
 * Each family is drawn in a weight that the page loads for it.
 */
const familySampleWeights: Record<string, string> = {
  body: 'regular',
  interface: 'regular',
  display: 'regular',
  'display-heavy': 'black',
  reward: 'bold',
}

/**
 * The font families and weights, then every named text style with an
 * English and a Finnish specimen and the values that the browser computed.
 */
export function TypeFoundation({ id, title }: FoundationHeading) {
  return (
    <FoundationSection
      id={id}
      title={title}
      summary="Five families, five weights and one named style for each text of the reference. A part takes a named style; it never sets a family, size, line height or tracking of its own."
    >
      <FoundationGroup title="Families">
        <ul className={styles.rows}>
          {fontFamilyTokens.map((token) => (
            <li key={token} className={styles.row}>
              <p
                className={joinClassNames(
                  styles.familySample,
                  styles[`family-${tokenSuffix(token, '--font-family-')}`],
                  styles[`weight-${familySampleWeights[tokenSuffix(token, '--font-family-')]}`],
                )}
              >
                {typeSpecimens.english} · {typeSpecimens.finnish}
              </p>
              <code>{token}</code>
              <span className={styles.value}>
                <TokenValue token={token} />
              </span>
            </li>
          ))}
        </ul>
      </FoundationGroup>
      <FoundationGroup title="Weights">
        <ul className={styles.rows}>
          {fontWeightTokens.map((token) => (
            <li key={token} className={styles.row}>
              <p
                className={joinClassNames(
                  styles.familySample,
                  styles[`weight-${tokenSuffix(token, '--font-weight-')}`],
                )}
              >
                {typeSpecimens.english}
              </p>
              <code>{token}</code>
              <span className={styles.value}>
                <TokenValue token={token} />
              </span>
            </li>
          ))}
        </ul>
      </FoundationGroup>
      <FoundationGroup title="Named styles">
        <ul className={styles.rows}>
          {typeStyleNames.map((name) => (
            <li key={name} className={styles.row} data-type-style={name}>
              <code>{name}</code>
              <ComputedTypeValues className={styles.typeValues}>
                <p className={joinClassNames(styles.typeSample, styles[`style-${name}`])}>
                  {typeSpecimens.english}
                </p>
                <p className={joinClassNames(styles.typeSample, styles[`style-${name}`])} lang="fi">
                  {typeSpecimens.finnish}
                </p>
              </ComputedTypeValues>
            </li>
          ))}
        </ul>
      </FoundationGroup>
    </FoundationSection>
  )
}
