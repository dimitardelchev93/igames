import type { Language } from '@/i18n/languages'
import { countedText } from '@/utils/textTemplate'

import type { AccountApiError } from './api/accountClient'
import type { AccountText, CredentialsField } from './credentialsRules'

/**
 * Where the form shows a refusal of the server: at one field, or as one
 * message for the whole form.
 */
export type CredentialsProblem = Readonly<{
  field: CredentialsField | null
  message: string
}>

const SECONDS_PER_MINUTE = 60

/**
 * The text of a refusal of a sign-in or a registration. A wrong alias and a
 * wrong password have one message, as the server answers. The wait of a
 * rate limit is in whole minutes, rounded up.
 */
export function describeCredentialsProblem(
  error: AccountApiError,
  text: AccountText,
  language: Language,
): CredentialsProblem {
  const { errors } = text
  switch (error.code) {
    case 'invalid_credentials':
      return { field: null, message: errors.invalidCredentials }
    case 'alias_taken':
      return { field: 'alias', message: errors.aliasTaken }
    case 'rate_limited': {
      const seconds = error.retryAfterSeconds ?? SECONDS_PER_MINUTE
      const minutes = Math.max(1, Math.ceil(seconds / SECONDS_PER_MINUTE))
      return { field: null, message: countedText(errors.rateLimited, minutes, language) }
    }
    case 'registration_closed':
      return { field: null, message: errors.registrationClosed }
    case 'server_busy':
      return { field: null, message: errors.serverBusy }
    case 'network_error':
      return { field: null, message: errors.network }
    default:
      return { field: null, message: errors.unexpected }
  }
}
