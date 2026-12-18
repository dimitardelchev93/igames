import { ReferenceIcon } from '@/components/ui/ReferenceIcon'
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
  | { kind: 'picture'; art: PromotionArt; text: PromotionPanelText }
>

function PromotionArtImage({ art, alt }: Readonly<{ art: PromotionArt; alt: string }>) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={styles.art}
      src={art.standard.src}
      srcSet={`${art.standard.src} 1x, ${art.double.src} 2x`}
      width={art.standard.width}
      height={art.standard.height}
      alt={alt}
      loading="lazy"
      decoding="async"
    />
  )
}

/**
 * One promotion panel: a violet outline, a hard violet shadow and a glow on
 * the ink surface. A text panel has the violet label, the title with its
 * violet full stop, an optional body text and an optional round arrow link,
 * with its art on the end side. A picture panel is one picture. At its full
 * width a panel is the reference panel; a narrower panel grows taller, keeps
 * the text sizes and shows its art in a band at the top.
 */
export function PromotionPanel(props: PromotionPanelProps) {
  if (props.kind === 'picture') {
    return (
      <div className={styles.panel} data-kind="picture">
        <PromotionArtImage art={props.art} alt={props.text.pictureName ?? ''} />
      </div>
    )
  }

  const { art, text, titleSize, href } = props
  return (
    <div className={styles.panel} data-kind="text">
      <PromotionArtImage art={art} alt="" />
      <div className={styles.text}>
        <p className={styles.eyebrow}>{text.eyebrow}</p>
        <div className={styles.copy}>
          <p className={styles.title} data-size={titleSize}>
            {text.title}
            <span className={styles.stop}>.</span>
          </p>
          {text.body ? <p className={styles.body}>{text.body}</p> : null}
          {href ? (
            <a className={styles.action} href={href}>
              <ReferenceIcon name="chevronRightSmall" />
              <span className={styles.actionName}>{text.actionName}</span>
            </a>
          ) : null}
        </div>
      </div>
    </div>
  )
}
