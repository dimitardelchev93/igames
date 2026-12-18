'use client'

import type { ComponentPropsWithRef } from 'react'
import { useId, useState } from 'react'

import { joinClassNames } from '@/utils/classNames'

import { IconButton } from './IconButton'
import styles from './TextField.module.scss'

export type TextFieldProps = Omit<ComponentPropsWithRef<'input'>, 'type' | 'children'> &
  Readonly<{
    label: string
    type?: 'text' | 'password' | 'email'
    /** A help text below the field. */
    hint?: string
    /** The error message. It marks the field invalid and links to it. */
    error?: string
    /** The names of the password toggle in both states. */
    showPasswordLabel?: string
    hidePasswordLabel?: string
  }>

function EyeIcon({ crossed }: { crossed: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path
        d="M1.75 10S4.75 4.25 10 4.25 18.25 10 18.25 10 15.25 15.75 10 15.75 1.75 10 1.75 10Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.5" />
      {crossed ? (
        <path d="M3 3l14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      ) : null}
    </svg>
  )
}

function ErrorIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.75" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 4.5v4.25M8 11v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

/**
 * A labelled text input with the field look of the sort select. A password
 * field has a toggle that shows or hides the text and keeps its own name. An
 * error marks the input invalid and is linked to it with the hint.
 */
export function TextField({
  label,
  type = 'text',
  hint,
  error,
  showPasswordLabel = 'Show password',
  hidePasswordLabel = 'Hide password',
  id,
  className,
  ...inputProps
}: TextFieldProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const hintId = `${inputId}-hint`
  const errorId = `${inputId}-error`
  const [passwordShown, setPasswordShown] = useState(false)
  const isPassword = type === 'password'
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ')

  return (
    <div className={joinClassNames(styles.field, className)}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      <div className={joinClassNames(styles.control, error ? styles.invalid : null)}>
        <input
          {...inputProps}
          id={inputId}
          type={isPassword && passwordShown ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={styles.input}
        />
        {isPassword ? (
          <IconButton
            variant="plain"
            label={passwordShown ? hidePasswordLabel : showPasswordLabel}
            aria-pressed={passwordShown}
            aria-controls={inputId}
            className={styles.toggle}
            onClick={() => setPasswordShown((shown) => !shown)}
          >
            <EyeIcon crossed={passwordShown} />
          </IconButton>
        ) : null}
      </div>
      {hint ? (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className={styles.error}>
          <ErrorIcon />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  )
}
