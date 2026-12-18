/**
 * The markup attribute of each header control that opens the account panel:
 * the avatar button and, below the compact actions width, the menu button.
 * When the account dialog closes and the control that opened it is gone (it
 * was in a closed panel), focus goes to the first visible one.
 */
export const accountTriggerAttribute = 'data-account-trigger'

/**
 * The attribute on the root element while the first session check of a
 * visitor with the session hint cookie runs. A script in the document head
 * sets it before the first paint; the account state removes it when the check
 * ends. While it is set, the header keeps the size of each account part and
 * shows no guest value, so a signed-in visitor never sees the guest preview
 * or another account's values as the current account.
 */
export const accountCheckingAttribute = 'data-account-checking'
