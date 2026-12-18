import styles from './FooterMarks.module.scss'

export type FooterMarksProps = Readonly<{
  /** The name of the list for assistive technology, for example "Demo marks". */
  label: string
  marks: readonly string[]
}>

/**
 * The outlined marks below the footer intro. They are plain labels, not links
 * and not images, so the demo makes no claim of a licence.
 */
export function FooterMarks({ label, marks }: FooterMarksProps) {
  return (
    <ul className={styles.marks} aria-label={label}>
      {marks.map((mark) => (
        <li key={mark} className={styles.mark}>
          {mark}
        </li>
      ))}
    </ul>
  )
}
