import type { Route } from 'next'
import Link from 'next/link'
import type { ComponentPropsWithRef, ReactNode } from 'react'

import styles from './Button.module.scss'

/**
 * primary: the filled violet action (Deposit, Read More).
 * secondary: the black action with a violet border (Load More).
 * The size follows the variant, as in the reference.
 */
export type ButtonVariant = 'primary' | 'secondary'

type SharedButtonProps = Readonly<{
  variant: ButtonVariant
  children: ReactNode
}>

type NativeButtonProps = Omit<ComponentPropsWithRef<'button'>, 'children'>

export type ButtonAsButtonProps = SharedButtonProps &
  NativeButtonProps &
  Readonly<{
    href?: never
    /**
     * The action is running. The button keeps its size and its name, shows a
     * spinner, reports aria-busy and ignores activation until it ends.
     */
    pending?: boolean
  }>

type NativeLinkProps = Omit<ComponentPropsWithRef<typeof Link>, 'children' | 'href'>

export type ButtonAsLinkProps = SharedButtonProps &
  NativeLinkProps &
  Readonly<{
    href: Route
    pending?: never
    disabled?: never
  }>

export type ButtonProps = ButtonAsButtonProps | ButtonAsLinkProps

function joinClassNames(...names: ReadonlyArray<string | false | undefined>): string {
  return names.filter(Boolean).join(' ')
}

function isLinkProps(props: ButtonProps): props is ButtonAsLinkProps {
  return typeof props.href === 'string'
}

function ButtonContent({ pending, children }: { pending: boolean; children: ReactNode }) {
  return (
    <>
      {pending ? <span className={styles.spinner} aria-hidden="true" /> : null}
      <span className={styles.label}>{children}</span>
    </>
  )
}

export function Button(props: ButtonProps) {
  if (isLinkProps(props)) {
    const { variant, children, className, ...linkProps } = props
    return (
      <Link {...linkProps} className={joinClassNames(styles.button, styles[variant], className)}>
        <ButtonContent pending={false}>{children}</ButtonContent>
      </Link>
    )
  }

  const {
    variant,
    children,
    className,
    pending = false,
    type = 'button',
    onClick,
    ...buttonProps
  } = props
  return (
    <button
      {...buttonProps}
      type={pending ? 'button' : type}
      onClick={pending ? undefined : onClick}
      aria-disabled={pending || buttonProps['aria-disabled'] || undefined}
      aria-busy={pending || undefined}
      data-pending={pending || undefined}
      className={joinClassNames(styles.button, styles[variant], className)}
    >
      <ButtonContent pending={pending}>{children}</ButtonContent>
    </button>
  )
}
