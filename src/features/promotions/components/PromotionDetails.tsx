import Link from 'next/link'
import type { ReactNode } from 'react'

import { gamesPagePath } from '@/config/routes'
import type { PromotionArt, PromotionDetailsText } from '@/content/entries/promotions'
import { localizedRoute } from '@/i18n/languageAddress'
import type { Language } from '@/i18n/languages'

import styles from './PromotionDetails.module.scss'

export type PromotionDetailsProps = Readonly<{
  language: Language
  text: PromotionDetailsText
  art: PromotionArt
  /**
   * The heading element with the heading text: the level-one heading on the
   * page, and a heading of the level that its place needs elsewhere.
   */
  heading: ReactNode
}>

/**
 * The content of a promotion page: the violet label, the level-one heading,
 * the art of its panel in a panel frame, a few sentences and a link back to
 * the Games page. On a wide window the text is at the start and the art at
 * the end; on a narrow one the art comes between the heading and the
 * sentences.
 */
export function PromotionDetails({ language, text, art, heading }: PromotionDetailsProps) {
  return (
    <div className={styles.details}>
      <div className={styles.heading}>
        <p className={styles.eyebrow}>{text.eyebrow}</p>
        {heading}
      </div>
      <div className={styles.picture}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={art.standard.src}
          srcSet={`${art.standard.src} 1x, ${art.double.src} 2x`}
          width={art.standard.width}
          height={art.standard.height}
          alt=""
        />
      </div>
      <div className={styles.copy}>
        {text.paragraphs.map((paragraph) => (
          <p key={paragraph} className={styles.paragraph}>
            {paragraph}
          </p>
        ))}
        <Link className={styles.back} href={localizedRoute(gamesPagePath, language)}>
          {text.backLink}
        </Link>
      </div>
    </div>
  )
}
