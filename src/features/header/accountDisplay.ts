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
 * What the header shows for the visitor:
 * - checking: a session check runs; each part keeps its size and shows no value.
 * - guest: the sample values, marked as a preview in the account panel.
 * - account: the values of a signed-in account.
 */
export type AccountDisplay =
  | Readonly<{ status: 'checking' }>
  | Readonly<{ status: 'guest'; values: AccountValues }>
  | Readonly<{ status: 'account'; alias: string; values: AccountValues }>

/**
 * The reference values: AP, Level 7, 82%, NEXT 10 FS, and two unread
 * rewards and two unread notifications.
 */
export const guestAccountValues: AccountValues = Object.freeze({
  initials: 'AP',
  level: 7,
  progressPercent: 82,
  nextRewardFreeSpins: 10,
  unreadRewards: 2,
  unreadNotifications: 2,
  rewardItems: Object.freeze(['welcome-free-spins', 'level-up-bonus'] as const),
  notificationItems: Object.freeze(['new-games', 'favourites-tip'] as const),
})

export const guestAccountDisplay: AccountDisplay = Object.freeze({
  status: 'guest',
  values: guestAccountValues,
})

/**
 * The values of the display, or null while the session check runs.
 */
export function readAccountValues(display: AccountDisplay): AccountValues | null {
  return display.status === 'checking' ? null : display.values
}
