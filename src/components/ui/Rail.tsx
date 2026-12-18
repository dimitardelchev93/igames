import type { ReactNode } from 'react'

import { scrollerAttribute } from '@/config/layoutAttributes'
import { joinClassNames } from '@/utils/classNames'

import styles from './Rail.module.scss'
import { RailBehaviour, type RailControlLabels } from './RailBehaviour'

/**
 * none: no fade. end: a fade over the end of the visible row. both: a fade
 * at each end. The fade is a decoration and takes no pointer event.
 */
export type RailFade = 'none' | 'end' | 'both'

/** The accessible name of the list: a text, or the id of a visible heading. */
type RailName =
  Readonly<{ label: string; labelledBy?: never }> | Readonly<{ labelledBy: string; label?: never }>

export type RailProps = RailName &
  Readonly<{
    /** The items, each a `RailItem`. */
    children: ReactNode
    fade?: RailFade
    /**
     * The labels of the previous and next step controls. Without them the
     * rail has no controls; touch, wheel, trackpad and keyboard focus scroll
     * it in each case.
     */
    controls?: RailControlLabels
    /**
     * The caller's class. It sets the item gap, the padding and the fade
     * through the custom properties `--rail-gap`, `--rail-padding-block-start`,
     * `--rail-padding-block-end`, `--rail-padding-inline-start`,
     * `--rail-padding-inline-end`, `--rail-fade-size` and `--rail-fade-colour`.
     */
    className?: string
  }>

/**
 * One row of items that scrolls sideways inside itself; the page never
 * scrolls sideways. The list, the scrolling and the fade are server-rendered
 * and work with no script. The client part keeps a focused item clear of the
 * fades and draws the optional step controls; a rail with no fade and no
 * controls has no client part.
 */
export function Rail({
  children,
  fade = 'none',
  controls,
  className,
  label,
  labelledBy,
}: RailProps) {
  return (
    <div className={joinClassNames(styles.rail, className)} data-fade={fade}>
      <ul
        className={styles.track}
        aria-label={label}
        aria-labelledby={labelledBy}
        {...{ [scrollerAttribute]: '' }}
      >
        {children}
      </ul>
      {fade === 'both' ? (
        <span className={joinClassNames(styles.fade, styles.fadeStart)} aria-hidden="true" />
      ) : null}
      {fade === 'none' ? null : (
        <span className={joinClassNames(styles.fade, styles.fadeEnd)} aria-hidden="true" />
      )}
      {fade === 'none' && !controls ? null : <RailBehaviour controls={controls} />}
    </div>
  )
}

/**
 * One item of a rail. Its width comes from the caller's class; it never
 * shrinks.
 */
export function RailItem({
  children,
  className,
}: Readonly<{ children: ReactNode; className?: string }>) {
  return <li className={joinClassNames(styles.item, className)}>{children}</li>
}
