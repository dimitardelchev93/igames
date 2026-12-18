import { Children, type ReactNode } from 'react'

import { scrollerAttribute } from '@/config/layoutAttributes'
import { joinClassNames } from '@/utils/classNames'

import styles from './Rail.module.scss'
import { RailBehaviour, type RailControlLabels, type RailPagination } from './RailBehaviour'
import { RailOverflow } from './RailOverflow'

export type { RailPagination } from './RailBehaviour'

/**
 * none: no fade. end: a fade over the end of the visible row. both: a fade
 * at each end. overflow: a fade at each end that shows only while a part of
 * an item is beyond that end; it adds no padding, so the scroll range and the
 * item positions stay the same as the fades come and go. The fade is a
 * decoration and takes no pointer event.
 */
export type RailFade = 'none' | 'end' | 'both' | 'overflow'

/**
 * reach: a step control shows when the rail can move that way. hover: it
 * shows only while a mouse is also over the rail, so the row has no control
 * at rest.
 */
export type RailControlsReveal = 'reach' | 'hover'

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
    controlsReveal?: RailControlsReveal
    /**
     * One dot for each item, after the row. The dot of the slide at the
     * scroll position is current; a press on a dot goes to its slide. With
     * controls, a step goes to the previous or the next slide.
     */
    pagination?: RailPagination
    /** start: each item snaps to the start of the visible row. */
    snap?: 'start'
    /**
     * A mouse can drag the row sideways. Touch, a trackpad, a wheel and the
     * keyboard scroll the row in each case.
     */
    mouseDrag?: boolean
    /**
     * With `mouseDrag`: after a drag a flick coasts on and slows down; with
     * pagination or snapping the row then glides to a slide target, and with
     * snapping a drag moves one slide at most. New input stops the motion at
     * once, and with the reduced motion preference the row goes to its
     * target at once.
     */
    dragMomentum?: boolean
    /**
     * The row moves by itself, slowly, for at most five seconds of motion
     * each time it comes on the screen, and needs no pause control. A hover
     * holds it; manual input and keyboard focus end it for that time; with
     * the reduced motion preference it never moves.
     */
    autoplay?: boolean
    /**
     * Keeps the item that holds `aria-current`, such as the chip of the
     * current category, clear of the fades: when the rail loads, when the
     * current item changes and when the width changes. It moves the row
     * only, at once. It never moves the row while an item of the row has
     * keyboard focus, during a press or a drag, or after the visitor has
     * moved the row, until the current item changes.
     */
    keepCurrentClear?: boolean
    /**
     * The caller's class. It sets the item gap, the padding and the fade
     * through the custom properties `--rail-gap`, `--rail-padding-block-start`,
     * `--rail-padding-block-end`, `--rail-padding-inline-start`,
     * `--rail-padding-inline-end`, `--rail-fade-size` and `--rail-fade-colour`,
     * and optionally the paint of a fade with `--rail-fade-start-image` and
     * `--rail-fade-end-image` and the distance of a step control from its edge
     * with `--rail-control-inset-start` and `--rail-control-inset-end`.
     */
    className?: string
  }>

/**
 * One row of items that scrolls sideways inside itself; the page never
 * scrolls sideways. The list, the scrolling, the fade and the dots are
 * server-rendered and work with no script, the dots with the first slide
 * current. The client part keeps a focused item clear of the fades and draws
 * the optional step controls, dots and mouse drag; a rail with none of these
 * and no fade has no client part.
 */
export function Rail({
  children,
  fade = 'none',
  controls,
  controlsReveal = 'reach',
  pagination,
  snap,
  mouseDrag = false,
  dragMomentum = false,
  autoplay = false,
  keepCurrentClear = false,
  className,
  label,
  labelledBy,
}: RailProps) {
  if (pagination && process.env.NODE_ENV !== 'production') {
    const count = Children.toArray(children).length
    if (count !== pagination.slideLabels.length) {
      throw new Error(
        `A rail with pagination needs one slide label for each item: ${count} items, ${pagination.slideLabels.length} labels`,
      )
    }
  }
  const track = (
    <ul
      className={styles.track}
      aria-label={label}
      aria-labelledby={labelledBy}
      {...{ [scrollerAttribute]: '' }}
    >
      {children}
    </ul>
  )
  const fades = (
    <>
      {fade === 'both' || fade === 'overflow' ? (
        <span className={joinClassNames(styles.fade, styles.fadeStart)} aria-hidden="true" />
      ) : null}
      {fade === 'none' ? null : (
        <span className={joinClassNames(styles.fade, styles.fadeEnd)} aria-hidden="true" />
      )}
      {fade === 'overflow' ? <RailOverflow /> : null}
    </>
  )
  const behaviour = {
    controls,
    pagination,
    snap: snap === 'start',
    mouseDrag,
    dragMomentum: mouseDrag && dragMomentum,
    autoplay,
    keepCurrentClear,
  }
  const hasBehaviour =
    fade !== 'none' || controls || pagination || mouseDrag || autoplay || keepCurrentClear
  return (
    <div
      className={joinClassNames(styles.rail, className)}
      data-fade={fade}
      data-overflow={fade === 'overflow' ? 'end' : undefined}
      data-snap={snap}
      data-drag={mouseDrag ? 'mouse' : undefined}
      data-controls-reveal={controls && controlsReveal === 'hover' ? 'hover' : undefined}
    >
      {pagination ? (
        <RailBehaviour {...behaviour}>
          {track}
          {fades}
        </RailBehaviour>
      ) : (
        <>
          {track}
          {fades}
          {hasBehaviour ? <RailBehaviour {...behaviour} /> : null}
        </>
      )}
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
