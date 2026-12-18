import { PageHeading } from '@/components/layout/PageHeading'
import { catalogueHeadingId } from '@/config/landmarks'

import underline from '../heading/heading-underline.png'
import denseUnderline from '../heading/heading-underline-2x.png'
import styles from './GamesHeading.module.scss'

type GamesHeadingProps = Readonly<{
  /** The page name in the page language, from `common.pageNames.games`. */
  children: string
}>

/**
 * The page heading with the painted brush stroke under the start of the
 * title. The stroke is a decoration: it has an empty text alternative, and
 * its width and height reserve its box before the picture loads. A dense
 * screen takes the picture at twice the size.
 */
export function GamesHeading({ children }: GamesHeadingProps) {
  return (
    <div className={styles.heading}>
      <PageHeading id={catalogueHeadingId}>{children}</PageHeading>
      {/* eslint-disable-next-line @next/next/no-img-element -- a 155 by 13 px decoration needs no image service */}
      <img
        className={styles.underline}
        src={underline.src}
        srcSet={`${underline.src} 1x, ${denseUnderline.src} 2x`}
        width={underline.width}
        height={underline.height}
        alt=""
        decoding="async"
      />
    </div>
  )
}
