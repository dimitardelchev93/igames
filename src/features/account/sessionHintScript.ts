import { accountCheckingAttribute } from '@/config/accountAttributes'

import { ACCOUNT_SESSION_HINT_COOKIE } from './api/contract'

/**
 * Marks the root element before the first paint when the session hint
 * cookie is there, so the header hides the guest values of the prerendered
 * HTML until the first session check ends. It reads only whether the cookie
 * exists; the cookie has no secret. The account provider removes the mark.
 */
export const sessionHintScript = `(function () {
  try {
    if (document.cookie.split(';').some(function (pair) {
      return pair.trim() === '${ACCOUNT_SESSION_HINT_COOKIE}=1'
    })) {
      document.documentElement.setAttribute('${accountCheckingAttribute}', '')
    }
  } catch (error) {}
})()`

/** The id of the hint script: the language layout renders it once. */
export const sessionHintScriptId = 'account-session-hint'
