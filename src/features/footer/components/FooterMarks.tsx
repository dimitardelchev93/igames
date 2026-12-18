import type { FooterMark } from '@/content/entries/footer'

import styles from './FooterMarks.module.scss'

export type FooterMarksProps = Readonly<{
  /** The name of the list for assistive technology, for example "Demo marks". */
  label: string
  marks: readonly FooterMark[]
}>

function MarkImage({ mark }: Readonly<{ mark: Extract<FooterMark, { kind: 'image' }> }>) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={styles.image}
      src={mark.image.src}
      width={Math.round(mark.width)}
      height={Math.round(mark.height)}
      style={{ inlineSize: `${mark.width}px`, blockSize: `${mark.height}px` }}
      alt={mark.name}
    />
  )
}

/**
 * The marks below the footer intro, in one row: image marks at their display
 * size and outlined text marks. Each mark has one accessible name. No mark is
 * a link or a control.
 */
export function FooterMarks({ label, marks }: FooterMarksProps) {
  return (
    <ul className={styles.marks} aria-label={label}>
      {marks.map((mark) => (
        <li key={mark.name} className={mark.kind === 'text' ? styles.textMark : styles.imageMark}>
          {mark.kind === 'text' ? mark.name : <MarkImage mark={mark} />}
        </li>
      ))}
    </ul>
  )
}
