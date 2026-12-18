import type { Dictionary } from '@/i18n/dictionary'

import {
  ALIAS_MAX_LENGTH,
  ALIAS_MIN_LENGTH,
  ALIAS_PATTERN,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from './api/contract'

export type AccountText = Dictionary['account']

export type CredentialsMode = 'log-in' | 'create-account'

export type CredentialsField = 'alias' | 'password'

export type FieldErrorKey = keyof Pick<
  AccountText['errors'],
  | 'aliasRequired'
  | 'aliasLength'
  | 'aliasCharacters'
  | 'aliasEmail'
  | 'passwordRequired'
  | 'passwordLength'
>

export type FieldErrors = Readonly<Partial<Record<CredentialsField, FieldErrorKey>>>

/** The alias as the server stores it: no space around it, in lower case. */
export function normalizeAliasInput(alias: string): string {
  return alias.trim().toLowerCase()
}

/** The password length as the server counts it: code points after NFKC. */
function countPasswordCodePoints(password: string): number {
  return [...password.normalize('NFKC')].length
}

function checkAlias(alias: string): FieldErrorKey | null {
  const normalized = normalizeAliasInput(alias)
  if (normalized.length === 0) return 'aliasRequired'
  if (normalized.includes('@')) return 'aliasEmail'
  if (normalized.length < ALIAS_MIN_LENGTH || normalized.length > ALIAS_MAX_LENGTH) {
    return 'aliasLength'
  }
  return ALIAS_PATTERN.test(normalized) ? null : 'aliasCharacters'
}

function checkPassword(password: string): FieldErrorKey | null {
  if (password.length === 0) return 'passwordRequired'
  const length = countPasswordCodePoints(password)
  return length < PASSWORD_MIN_LENGTH || length > PASSWORD_MAX_LENGTH ? 'passwordLength' : null
}

/**
 * The checks of the form before a request, from the limits of the API
 * contract. The server checks the same rules again; these only save a round
 * trip and point at the field to correct.
 */
export function findFieldErrors(alias: string, password: string): FieldErrors {
  const aliasError = checkAlias(alias)
  const passwordError = checkPassword(password)
  return {
    ...(aliasError ? { alias: aliasError } : {}),
    ...(passwordError ? { password: passwordError } : {}),
  }
}
