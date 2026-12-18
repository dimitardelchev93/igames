import type { CSSProperties } from 'react'

import { FoundationGroup, type FoundationHeading, FoundationSection } from './FoundationSection'
import styles from './Foundations.module.scss'
import { radiusTokens, shadowTokens, strokeTokens } from './foundationTokens'
import { TokenValue } from './TokenValue'

function ShapeList({
  tokens,
  shapeClassName,
}: {
  tokens: readonly string[]
  shapeClassName: string
}) {
  return (
    <ul className={styles.swatches}>
      {tokens.map((token) => (
        <li key={token} className={styles.swatchItem}>
          <span
            aria-hidden="true"
            className={shapeClassName}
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
 * The line widths, the corner radii and the shadows, each drawn.
 */
export function LineFoundation({ id, title }: FoundationHeading) {
  return (
    <FoundationSection
      id={id}
      title={title}
      summary="Line widths, corner radii and shadows, each drawn on its own box. The promotion values are the standard values multiplied by the promotion scale. A line between two parts of the content is a Divider."
    >
      <FoundationGroup title="Line widths">
        <ShapeList tokens={strokeTokens} shapeClassName={styles.stroke ?? ''} />
      </FoundationGroup>
      <FoundationGroup title="Radius">
        <ShapeList tokens={radiusTokens} shapeClassName={styles.radius ?? ''} />
      </FoundationGroup>
      <FoundationGroup title="Shadows">
        <ShapeList tokens={shadowTokens} shapeClassName={styles.shadow ?? ''} />
      </FoundationGroup>
    </FoundationSection>
  )
}
