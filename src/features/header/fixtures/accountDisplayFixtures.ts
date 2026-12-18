import { guestAccountValues, type AccountDisplay } from '../accountDisplay'

/**
 * The account states that the gallery and the tests show beside the guest
 * default: the seeded demo account with the reference values, a new account
 * at Level 0 with no reward and empty lists, the session check, and wide
 * values that the header must take with no change of its layout.
 */
export const seededAccountDisplay: AccountDisplay = Object.freeze({
  status: 'account',
  alias: 'demo',
  values: guestAccountValues,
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

export const wideAccountDisplay: AccountDisplay = Object.freeze({
  status: 'account',
  alias: 'wide-values',
  values: Object.freeze({
    ...guestAccountValues,
    initials: 'MÄK',
    level: 99,
    progressPercent: 100,
    nextRewardFreeSpins: 250,
    unreadRewards: 120,
    unreadNotifications: 99,
  }),
})
