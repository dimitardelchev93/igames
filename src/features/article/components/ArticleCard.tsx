import type { ArticlePosition } from '@/content/entries/article'

import styles from './ArticlePanel.module.scss'

export type ArticleCardProps = Readonly<{
  position: ArticlePosition
  /** The id of the title, which names the card. */
  titleId: string
  readMore: string
  readLess: string
  /** Shows the Read More text at first; the gallery uses it to show the open state. */
  initiallyOpen?: boolean
}>

/**
 * One article position: a card with a violet rule along part of its top
 * edge and a hard violet shadow, which gives it the asymmetric border of the
 * reference. The title and the intro show at once; Read More is a native
 * disclosure, so it opens and closes with no script and the browser's find
 * in page reaches the hidden text.
 */
export function ArticleCard({
  position,
  titleId,
  readMore,
  readLess,
  initiallyOpen = false,
}: ArticleCardProps) {
  return (
    <article className={styles.card} aria-labelledby={titleId}>
      <div className={styles.rule} aria-hidden="true" />
      <div className={styles.body}>
        <div className={styles.text}>
          <h3 id={titleId} className={styles.title}>
            {position.title}
          </h3>
          <p className={styles.intro}>{position.intro}</p>
        </div>
        <details className={styles.more} open={initiallyOpen}>
          <summary className={styles.readMore}>
            <span className={styles.whenClosed}>{readMore}</span>
            <span className={styles.whenOpen}>{readLess}</span>
          </summary>
          <div className={styles.moreText}>
            {position.more.map((block) =>
              block.kind === 'heading' ? (
                <h4 key={block.text} className={styles.moreHeading}>
                  {block.text}
                </h4>
              ) : (
                <p key={block.text} className={styles.paragraph}>
                  {block.text}
                </p>
              ),
            )}
          </div>
        </details>
      </div>
    </article>
  )
}
