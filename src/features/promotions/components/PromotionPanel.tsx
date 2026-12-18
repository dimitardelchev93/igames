import type { CSSProperties } from 'react'

import { ReferenceIcon } from '@/components/ui/ReferenceIcon'
import { decorationAttribute } from '@/config/layoutAttributes'
import type {
  PromotionArt,
  PromotionPanelText,
  PromotionTitleSize,
} from '@/content/entries/promotions'

import styles from './PromotionPanel.module.scss'

export type PromotionPanelProps = Readonly<
  | {
      kind: 'text'
      art: PromotionArt
      text: PromotionPanelText
      titleSize: PromotionTitleSize
      /** The address of the arrow link. A panel with no address has no arrow. */
      href?: string
    }
  | {
      kind: 'spotlight'
      art: PromotionArt
      text: PromotionPanelText
      titleSize: PromotionTitleSize
      /** The address of the whole panel, which is one link. */
      href: string
    }
>

/**
 * The art of a panel, in a decoration frame that fills the panel and crops
 * the picture. It is decoration: the text of the panel says what it shows.
 */
function PromotionArtImage({ art }: Readonly<{ art: PromotionArt }>) {
  return (
    <span className={styles.artFrame} aria-hidden="true" {...{ [decorationAttribute]: '' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={styles.art}
        src={art.standard.src}
        srcSet={`${art.standard.src} 1x, ${art.double.src} 2x`}
        width={art.standard.width}
        height={art.standard.height}
        alt=""
        loading="lazy"
        decoding="async"
      />
    </span>
  )
}

function artPositionStyle(art: PromotionArt): CSSProperties | undefined {
  return art.narrowPosition
    ? ({ '--promotion-art-position': art.narrowPosition } as CSSProperties)
    : undefined
}

/** The violet label, the title with its violet full stop and the body text. */
function PromotionHeading({
  text,
  titleSize,
}: Readonly<{ text: PromotionPanelText; titleSize: PromotionTitleSize }>) {
  return (
    <div className={styles.heading}>
      <p className={styles.eyebrow}>{text.eyebrow}</p>
      <p className={styles.title} data-size={titleSize}>
        {text.title}
        <span className={styles.stop}>.</span>
      </p>
      {text.body ? <p className={styles.body}>{text.body}</p> : null}
    </div>
  )
}

/**
 * One promotion panel: a violet outline, a hard violet shadow and a glow on
 * the ink surface, with the violet label, the title with its violet full
 * stop, an optional body text and the art on the end side.
 *
 * A text panel can have a round arrow link. A spotlight panel is one link as
 * a whole, and its arrow is a part of that link. At its full width a panel
 * is the reference panel; a narrower panel grows with its text, shows its
 * art at the full height and keeps the text on an ink block.
 */
export function PromotionPanel(props: PromotionPanelProps) {
  const { art, text, titleSize, href } = props

  if (props.kind === 'spotlight') {
    return (
      <a className={styles.panel} data-kind="spotlight" href={href} style={artPositionStyle(art)}>
        <PromotionArtImage art={art} />
        <div className={styles.text}>
          <PromotionHeading text={text} titleSize={titleSize} />
          <span className={styles.action} aria-hidden="true">
            <ReferenceIcon name="chevronRightSmall" />
          </span>
        </div>
      </a>
    )
  }

  return (
    <div className={styles.panel} data-kind="text" style={artPositionStyle(art)}>
      <PromotionArtImage art={art} />
      <div className={styles.text}>
        <PromotionHeading text={text} titleSize={titleSize} />
        {href ? (
          <a className={styles.action} href={href}>
            <ReferenceIcon name="chevronRightSmall" />
            <span className={styles.actionName}>{text.actionName}</span>
          </a>
        ) : null}
      </div>
    </div>
  )
}
