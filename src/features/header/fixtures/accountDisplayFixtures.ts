import type { AccountDisplay, AccountValues } from '../accountDisplay'

/**
 * The reference values of the seeded demo account: AP, Level 7, 82%,
 * NEXT 10 FS, and two unread rewards and two unread notifications.
 */
export const referenceAccountValues: AccountValues = Object.freeze({
  initials: 'AP',
  level: 7,
  progressPercent: 82,
  nextRewardFreeSpins: 10,
  unreadRewards: 2,
  unreadNotifications: 2,
  rewardItems: Object.freeze(['welcome-free-spins', 'level-up-bonus'] as const),
  notificationItems: Object.freeze(['new-games', 'favourites-tip'] as const),
})

/**
 * The account states that the gallery and the tests show beside the guest
 * default: the seeded demo account with the reference values, a new account
 * at Level 0 with no reward and empty lists, the session check, an outage,
 * accounts off, and wide values that the header must take with no change of
 * its layout.
 */
export const seededAccountDisplay: AccountDisplay = Object.freeze({
  status: 'account',
  alias: 'demo',
  values: referenceAccountValues,
})

export const newAccountDisplay: AccountDisplay = Object.freeze({
  status: 'account',
  alias: 'mika-k',
  values: Object.freeze({
    initials: 'MK',
    level: 0,
    progressPercent: 0,
    nextRewardFreeSpins: null,
    unreadRewards: 0,
    unreadNotifications: 0,
    rewardItems: Object.freeze([]),
    notificationItems: Object.freeze([]),
  }),
})

export const checkingAccountDisplay: AccountDisplay = Object.freeze({ status: 'checking' })

export const unavailableAccountDisplay: AccountDisplay = Object.freeze({ status: 'unavailable' })

export const accountsOffDisplay: AccountDisplay = Object.freeze({ status: 'off' })

export const wideAccountDisplay: AccountDisplay = Object.freeze({
  status: 'account',
  alias: 'wide-values',
  values: Object.freeze({
    ...referenceAccountValues,
    initials: 'MÄK',
    level: 99,
    progressPercent: 100,
    nextRewardFreeSpins: 250,
    unreadRewards: 120,
    unreadNotifications: 99,
  }),
})
