import 'server-only'

import { PASSWORD_MAX_LENGTH } from '@/features/account/api/contract'

import { isAlias, normalizeAlias } from '../accounts/aliasRule'
import { hasExactKeys } from '../http/jsonBody'
import { isAcceptablePassword } from '../passwords/passwordHash'

/**
 * The rules of the request bodies. A body must have exactly the named
 * fields, each one a string of the right form; anything else is refused.
 */
export type CredentialsBody = Readonly<{ alias: string; password: string }>

export type DeleteAccountBody = Readonly<{ password: string }>

/**
 * A raw text over four times the longest password is refused before NFKC,
 * so a huge string never reaches the normalization or the hash.
 */
function isPasswordText(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= PASSWORD_MAX_LENGTH * 4 &&
    isAcceptablePassword(value)
  )
}

export function readCredentialsBody(
  value: Readonly<Record<string, unknown>>,
): CredentialsBody | null {
  if (!hasExactKeys(value, ['alias', 'password'])) {
    return null
  }
  const { alias, password } = value
  if (typeof alias !== 'string' || !isPasswordText(password)) {
    return null
  }
  const normalizedAlias = normalizeAlias(alias)
  return isAlias(normalizedAlias) ? { alias: normalizedAlias, password } : null
}

export function readDeleteAccountBody(
  value: Readonly<Record<string, unknown>>,
): DeleteAccountBody | null {
  if (!hasExactKeys(value, ['password'])) {
    return null
  }
  const { password } = value
  return isPasswordText(password) ? { password } : null
}
