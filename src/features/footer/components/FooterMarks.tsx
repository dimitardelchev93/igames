import type { Route } from 'next'
import Link from 'next/link'

import type {
  FooterLinkKey,
  FooterMark,
  FooterMarkId,
  FooterMarkLink,
} from '@/content/entries/footer'

import { footerMarkTarget } from '../utils/footerNavigation'
import styles from './FooterMarks.module.scss'

export type FooterMarksProps = Readonly<{
  /** The name of the list for assistive technology, for example "Demo marks". */
  label: string
  marks: readonly FooterMark[]
  /** The link of each mark in the page language. */
  links: Readonly<Record<FooterMarkId, FooterMarkLink>>
  /** The address of each footer link, already in the page language. */
  addresses: Readonly<Record<FooterLinkKey, Route>>
}>

/**
 * The accessible name of a mark's link: the label of the mark, then the
 * description of its link.
 */
export function footerMarkName(mark: FooterMark, link: FooterMarkLink): string {
  return `${mark.label} – ${link.description}`
}

function MarkImage({
  mark,
  name,
}: Readonly<{ mark: Extract<FooterMark, { kind: 'image' }>; name: string }>) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={styles.image}
      src={mark.image.src}
      width={Math.round(mark.width)}
      height={Math.round(mark.height)}
      style={{ inlineSize: `${mark.width}px`, blockSize: `${mark.height}px` }}
      alt={name}
    />
  )
}

/**
 * The visible text of a text mark, then the rest of the link name as hidden
 * text, so the name starts with the words on the screen.
 */
function MarkText({ mark, link }: Readonly<{ mark: FooterMark; link: FooterMarkLink }>) {
  return (
    <>
      {mark.label}
      <span className={styles.description}> – {link.description}</span>
    </>
  )
}

/**
 * The marks below the footer intro, in one row: image marks at their display
 * size and outlined text marks. Each mark is one link with one accessible
 * name. A link to another site opens in a new tab and its name says so; a
 * footer page opens in the same tab.
 */
export function FooterMarks({ label, marks, links, addresses }: FooterMarksProps) {
  return (
    <ul className={styles.marks} aria-label={label}>
      {marks.map((mark) => {
        const link = links[mark.id]
        const target = footerMarkTarget(link.destination, addresses)
        const className = mark.kind === 'text' ? styles.textMark : styles.imageMark
        const content =
          mark.kind === 'text' ? (
            <MarkText mark={mark} link={link} />
          ) : (
            <MarkImage mark={mark} name={footerMarkName(mark, link)} />
          )
        return (
          <li key={mark.id} className={styles.mark}>
            {target.external ? (
              <a className={className} href={target.href} target="_blank" rel="noopener noreferrer">
                {content}
              </a>
            ) : (
              <Link className={className} href={target.href}>
                {content}
              </Link>
            )}
          </li>
        )
      })}
    </ul>
  )
}
