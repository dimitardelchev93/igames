'use client'

import { type FormEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react'

import { Button } from '@/components/ui/Button'
import { dialogFocusAttribute } from '@/components/ui/Dialog'
import { Notice } from '@/components/ui/Notice'
import { TextField } from '@/components/ui/TextField'
import type { Language } from '@/i18n/languages'

import { describeCredentialsProblem } from '../accountErrorText'
import type { AccountApiResult } from '../api/accountClient'
import type { AccountResponse, AccountSummary, CredentialsRequest } from '../api/contract'
import {
  findFieldErrors,
  normalizeAliasInput,
  type AccountText,
  type CredentialsField,
  type CredentialsMode,
} from '../credentialsRules'
import styles from '../components/CredentialsForm.module.scss'

export type CredentialsFormOptions = Readonly<{
  mode: CredentialsMode
  onModeChange: (mode: CredentialsMode) => void
  text: AccountText
  language: Language
  /**
   * Sends the request. `isWanted` tells, when the answer arrives, whether
   * the form still waits for it: a closed form or a change of form cancels.
   */
  submit: (
    mode: CredentialsMode,
    credentials: CredentialsRequest,
    isWanted: () => boolean,
  ) => Promise<AccountApiResult<AccountResponse>>
  onSucceeded: (account: AccountSummary, mode: CredentialsMode) => void
  /** False while the form is not shown: a pending request is then cancelled. */
  active?: boolean
}>

export type CredentialsFormParts = Readonly<{
  /** The fields, the line that changes the form and the message of the form. */
  form: ReactNode
  /** The submit button, for the actions of a dialog. It belongs to the form by its ID. */
  submitButton: ReactNode
}>

type FieldMessages = Readonly<Partial<Record<CredentialsField, string>>>

function withoutMessage(messages: FieldMessages, field: CredentialsField): FieldMessages {
  return Object.fromEntries(Object.entries(messages).filter(([name]) => name !== field))
}

/**
 * The form of "Log in" and "Create account": alias and password, the inline
 * checks of the contract, one message for a refusal of the server, and a
 * submitting state that ignores a second press. The two modes share the
 * typed values, so a change of the form keeps them. The submit button is a
 * separate part, so a dialog can keep it in sight above a phone keyboard.
 * A request has no time limit, because the server can queue the password
 * hash; the visitor cancels it by closing the form or by changing the form.
 * The form then is ready again, and it ignores the late answer.
 */
export function useCredentialsForm({
  mode,
  onModeChange,
  text,
  language,
  submit,
  onSucceeded,
  active = true,
}: CredentialsFormOptions): CredentialsFormParts {
  const formId = useId()
  const aliasId = `${formId}-alias`
  const passwordId = `${formId}-password`
  const [alias, setAlias] = useState('')
  const [password, setPassword] = useState('')
  const [fieldMessages, setFieldMessages] = useState<FieldMessages>({})
  const [formMessage, setFormMessage] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const pendingRef = useRef(false)
  const submissionRef = useRef(0)
  const activeRef = useRef(active)
  const [seenActive, setSeenActive] = useState(active)
  /**
   * The form clears what the visitor typed when it stops being shown, so the
   * next person at a shared computer never sees an alias or a password. The
   * clear is here, where the values live, and not at sign-out: `active` is
   * false in every state that hides the form (a closed dialog, Escape or
   * Cancel, Back to the game details, "Account created", Favourites), so one
   * rule covers each path, also a failed sign-in that never reaches a
   * sign-out. A change between Log in and Create account keeps the form
   * shown, so its values stay.
   */
  if (active !== seenActive) {
    setSeenActive(active)
    if (!active) {
      setPending(false)
      setAlias('')
      setPassword('')
      setFieldMessages({})
      setFormMessage(null)
    }
  }

  useEffect(() => {
    activeRef.current = active
    if (!active) {
      submissionRef.current += 1
      pendingRef.current = false
    }
  }, [active])
  const isNewAccount = mode === 'create-account'
  const action = isNewAccount ? text.createAccount : text.logIn

  const focusField = (field: CredentialsField) => {
    document.getElementById(field === 'alias' ? aliasId : passwordId)?.focus()
  }

  const changeMode = (next: CredentialsMode) => {
    submissionRef.current += 1
    pendingRef.current = false
    setPending(false)
    setFieldMessages({})
    setFormMessage(null)
    onModeChange(next)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pendingRef.current) {
      return
    }
    const errors = findFieldErrors(alias, password)
    const messages: FieldMessages = {
      ...(errors.alias ? { alias: text.errors[errors.alias] } : {}),
      ...(errors.password ? { password: text.errors[errors.password] } : {}),
    }
    setFormMessage(null)
    setFieldMessages(messages)
    if (errors.alias || errors.password) {
      focusField(errors.alias ? 'alias' : 'password')
      return
    }

    pendingRef.current = true
    setPending(true)
    submissionRef.current += 1
    const submission = submissionRef.current
    const isWanted = () => activeRef.current && submission === submissionRef.current
    const result = await submit(mode, { alias: normalizeAliasInput(alias), password }, isWanted)
    if (!isWanted()) {
      return
    }
    pendingRef.current = false
    setPending(false)
    if (result.ok) {
      setPassword('')
      onSucceeded(result.data.account, mode)
      return
    }
    const problem = describeCredentialsProblem(result.error, text, language)
    if (problem.field) {
      setFieldMessages({ [problem.field]: problem.message })
      focusField(problem.field)
    } else {
      setFormMessage(problem.message)
    }
  }

  const form = (
    <form
      id={formId}
      className={styles.form}
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
    >
      <TextField
        id={aliasId}
        label={text.alias}
        name="alias"
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        maxLength={64}
        hint={isNewAccount ? text.aliasHint : undefined}
        error={fieldMessages.alias}
        value={alias}
        onChange={(event) => {
          setAlias(event.target.value)
          setFieldMessages((messages) => withoutMessage(messages, 'alias'))
        }}
        {...{ [dialogFocusAttribute]: '' }}
      />
      <TextField
        id={passwordId}
        label={text.password}
        type="password"
        name="password"
        autoComplete={isNewAccount ? 'new-password' : 'current-password'}
        maxLength={512}
        hint={isNewAccount ? text.passwordHint : undefined}
        error={fieldMessages.password}
        showPasswordLabel={text.showPassword}
        hidePasswordLabel={text.hidePassword}
        value={password}
        onChange={(event) => {
          setPassword(event.target.value)
          setFieldMessages((messages) => withoutMessage(messages, 'password'))
        }}
      />
      <p className={styles.switchLine}>
        {isNewAccount ? text.haveAccount : text.noAccountYet}{' '}
        <button
          type="button"
          className={styles.switchButton}
          onClick={() => changeMode(isNewAccount ? 'log-in' : 'create-account')}
        >
          {isNewAccount ? text.logIn : text.createAccount}
        </button>
      </p>
      <div className={styles.message}>
        {formMessage ? <Notice tone="error">{formMessage}</Notice> : null}
      </div>
    </form>
  )

  const submitButton = (
    <Button variant="primary" type="submit" form={formId} pending={pending}>
      {action}
    </Button>
  )

  return { form, submitButton }
}
