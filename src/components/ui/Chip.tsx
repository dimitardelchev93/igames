import type { Route } from 'next'
import Link from 'next/link'
import type { ComponentPropsWithRef, ReactNode } from 'react'

import styles from './Chip.module.scss'

type SharedChipProps = Readonly<{
  /** The chip of the current category: filled, with Poppins text. */
  selected?: boolean
  /** A 16 px decorative icon before the label. */
  icon?: ReactNode
  children: ReactNode
}>

export type ChipAsLinkProps = SharedChipProps &
  Omit<ComponentPropsWithRef<typeof Link>, 'href' | 'children'> &
  Readonly<{
    /** A chip that changes the address is a link; selected sets aria-current. */
    href: Route
  }>

export type ChipAsButtonProps = SharedChipProps &
  Omit<ComponentPropsWithRef<'button'>, 'children'> &
  Readonly<{
    /** A chip that only filters is a toggle button; selected sets aria-pressed. */
    href?: never
  }>

export type ChipProps = ChipAsLinkProps | ChipAsButtonProps

function isLinkChip(props: ChipProps): props is ChipAsLinkProps {
  return typeof props.href === 'string'
}

function ChipContent({ icon, children }: Pick<SharedChipProps, 'icon' | 'children'>) {
  return (
    <>
      {icon ? (
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className={styles.label}>{children}</span>
    </>
  )
}

/**
 * A category chip, 36 px high: violet outline by default and violet fill when
 * selected.
 */
export function Chip(props: ChipProps) {
  if (isLinkChip(props)) {
    const { selected = false, icon, children, className, ...linkProps } = props
    return (
      <Link
        {...linkProps}
        aria-current={selected ? 'page' : undefined}
        className={[styles.chip, selected ? styles.selected : null, className]
          .filter(Boolean)
          .join(' ')}
      >
        <ChipContent icon={icon}>{children}</ChipContent>
      </Link>
    )
  }
  const { selected = false, icon, children, className, type = 'button', ...buttonProps } = props
  return (
    <button
      {...buttonProps}
      type={type}
      aria-pressed={selected}
      className={[styles.chip, selected ? styles.selected : null, className]
        .filter(Boolean)
        .join(' ')}
    >
      <ChipContent icon={icon}>{children}</ChipContent>
    </button>
  )
}
