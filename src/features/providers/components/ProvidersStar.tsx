import starLargeEcho from '@/assets/icons/star-large-echo.svg'
import starLarge from '@/assets/icons/star-large.svg'

import styles from './ProvidersPanel.module.scss'

/** The two painted layers of the 30 px star, at their reference positions. */
const starLayers = [
  { file: starLarge, left: 2.937, top: 2.063 },
  { file: starLargeEcho, left: 4.219, top: 2.656 },
] as const

/**
 * The star beside the providers heading: a line drawing and its fainter
 * echo. It is a decoration with no accessible name.
 */
export function ProvidersStar() {
  return (
    <span className={styles.star} aria-hidden="true">
      {starLayers.map(({ file, left, top }) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={file.src}
          src={file.src}
          width={file.width}
          height={file.height}
          alt=""
          style={{ insetInlineStart: `${left}px`, insetBlockStart: `${top}px` }}
        />
      ))}
    </span>
  )
}
