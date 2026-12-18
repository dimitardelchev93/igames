import type { CSSProperties } from 'react'

import { joinClassNames } from '@/utils/classNames'

import styles from './CarouselDots.module.scss'

/**
 * subtle: the inactive rings of the promotion rail, at 20%.
 * muted: the inactive rings of the article panel, at 40%.
 */
export type CarouselDotsTone = 'subtle' | 'muted'

export type CarouselDotsProps = Readonly<{
  /** The name of the group, for example "Promotions slides". */
  label: string
  count: number
  /** The index of the current slide, from 0. */
  current: number
  onSelect: (index: number) => void
  /** The name of one dot, for example "Slide 2 of 4". */
  getDotLabel: (index: number, count: number) => string
  tone: CarouselDotsTone
  className?: string
}>

/**
 * The slide picker of a rail: one native button for each slide, in a named
 * group. The current dot has aria-current. The component holds no state; the
 * rail that owns the slides passes the current index and the select handler.
 */
export function CarouselDots({
  label,
  count,
  current,
  onSelect,
  getDotLabel,
  tone,
  className,
}: CarouselDotsProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className={joinClassNames(styles.group, styles[tone], className)}
      style={{ '--carousel-dot-count': count } as CSSProperties}
    >
      {Array.from({ length: count }, (_, index) => (
        <button
          key={index}
          type="button"
          className={styles.dot}
          aria-current={index === current ? 'true' : undefined}
          onClick={() => onSelect(index)}
        >
          <span className={styles.label}>{getDotLabel(index, count)}</span>
        </button>
      ))}
    </div>
  )
}
