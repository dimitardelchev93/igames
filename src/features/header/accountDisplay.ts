import type { AccountSummary } from '@/features/account/api/contract'
import type { englishDictionary } from '@/i18n/dictionaries/en'

/**
 * The stable code of a reward or a notification. The dictionary holds its
 * text in each language, as the account API expects.
 */
export type AccountItemId = keyof typeof englishDictionary.header.items

/**
 * The values that the header and the account panel show: the initials, the
 * level, the progress, the next reward and the two counts of unread items,
 * with the items of both lists. No logic changes them.
 */
export type AccountValues = Readonly<
  Omit<AccountSummary, 'alias'> & {
    rewardItems: readonly AccountItemId[]
    notificationItems: readonly AccountItemId[]
  }
>

/**
 * The read state of the rewards or the notifications list of an account:
 * a failed read is not an empty list, and its panel offers Retry.
 */
export type AccountListStatus = 'loading' | 'ready' | 'failed'

export type AccountListsStatus = Readonly<{
  rewards: AccountListStatus
  notifications: AccountListStatus
}>

/**
 * What the header shows for the visitor:
 * - guest: nobody is signed in, or the first session check has not answered
 *   for a visitor with no session hint. The header offers Log in and Create
 *   account and shows no account value.
 * - checking: the first session check of a visitor with the session hint
 *   runs; the avatar and the level strip keep their size and show no value.
 * - account: the values of a signed-in account, and the read state of its
 *   lists; with no `lists`, both lists are ready.
 * - unavailable: the session check failed; the header says so in the place
 *   of Log in and offers Retry.
 * - off: the server has accounts off; the header keeps the place of Log in
 *   empty and shows no account control.
 */
export type AccountDisplay =
  | Readonly<{ status: 'guest' | 'checking' | 'unavailable' | 'off' }>
  | Readonly<{
      status: 'account'
      alias: string
      values: AccountValues
      lists?: AccountListsStatus
    }>

/** The display of a visitor with no account: the server HTML holds it. */
export const guestAccountDisplay: AccountDisplay = Object.freeze({ status: 'guest' })

/**
 * The values of a signed-in account, or null in each other state: no other
 * state has account values to show.
 */
export function readAccountValues(display: AccountDisplay): AccountValues | null {
  return display.status === 'account' ? display.values : null
}

/**
 * Each item code that the dictionary has a text for. The type makes the list
 * match the dictionary keys, with no dictionary text in the browser bundle.
 */
const knownAccountItemIds = Object.freeze({
  'welcome-free-spins': true,
  'level-up-bonus': true,
  'new-games': true,
  'favourites-tip': true,
} as const satisfies Record<AccountItemId, true>)

/** True for an item code that the dictionary has a text for. */
export function isAccountItemId(id: string): id is AccountItemId {
  return Object.hasOwn(knownAccountItemIds, id)
}

/**
 * The display of a signed-in account: the values of its summary and the
 * codes of its items. A code with no text in the dictionary is left out.
 */
export function displaySignedInAccount(
  summary: AccountSummary,
  rewardIds: readonly string[],
  notificationIds: readonly string[],
  lists?: AccountListsStatus,
): AccountDisplay {
  const { alias, ...values } = summary
  return {
    status: 'account',
    alias,
    ...(lists ? { lists } : {}),
    values: {
      ...values,
      rewardItems: rewardIds.filter(isAccountItemId),
      notificationItems: notificationIds.filter(isAccountItemId),
    },
  }
}
