import type { CSSProperties } from 'react'

import { joinClassNames } from '@/utils/classNames'

import { FoundationGroup, type FoundationHeading, FoundationSection } from './FoundationSection'
import styles from './Foundations.module.scss'
import { namedSpaceTokens, sizeTokens, spaceScaleTokens } from './foundationTokens'
import { TokenValue } from './TokenValue'

/**
 * One token drawn as a bar of its own length.
 */
export function MeasureRow({ token, capped = false }: { token: string; capped?: boolean }) {
  return (
    <li className={styles.measureRow}>
      <code>{token}</code>
      <span className={styles.value}>
        <TokenValue token={token} />
      </span>
      <span
        aria-hidden="true"
        className={joinClassNames(styles.bar, capped && styles.cappedBar)}
        style={{ '--sample': `var(${token})` } as CSSProperties}
      />
    </li>
  )
}

/**
 * The spacing scale, each named spacing value and each size, drawn to size.
 */
export function SpacingFoundation({ id, title }: FoundationHeading) {
  return (
    <FoundationSection
      id={id}
      title={title}
      summary="The spacing scale first, then one name for each reference value that is not on the scale, then the sizes of parts. A negative value is drawn by its length. A size wider than its column is cut at the column edge."
    >
      <FoundationGroup title="Scale">
        <ul className={styles.rows}>
          {spaceScaleTokens.map((token) => (
            <MeasureRow key={token} token={token} />
          ))}
        </ul>
      </FoundationGroup>
      <FoundationGroup title="Named spacing">
        <ul className={styles.rows}>
          {namedSpaceTokens.map((token) => (
            <MeasureRow key={token} token={token} />
          ))}
        </ul>
      </FoundationGroup>
      <FoundationGroup title="Sizes">
        <ul className={styles.rows}>
          {sizeTokens.map((token) => (
            <MeasureRow key={token} token={token} capped />
          ))}
        </ul>
      </FoundationGroup>
    </FoundationSection>
  )
}
