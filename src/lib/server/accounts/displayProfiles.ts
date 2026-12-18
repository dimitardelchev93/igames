import 'server-only'

import type { AccountItemKind } from '@/features/account/api/contract'

/**
 * The display values of an account are fixed when the account is created.
 * No logic changes them: there is no progression and no reward service. The
 * item IDs are stable codes; the page dictionary holds their text.
 */
export type DisplayProfile = Readonly<{
  level: number
  progressPercent: number
  nextRewardFreeSpins: number | null
  items: Readonly<Record<AccountItemKind, readonly string[]>>
}>

export const NEW_ACCOUNT_PROFILE: DisplayProfile = Object.freeze({
  level: 0,
  progressPercent: 0,
  nextRewardFreeSpins: null,
  items: Object.freeze({ reward: [], notification: [] }),
})

/** The values of the reference design: AP, Level 7, 82%, NEXT 10 FS, two and two unread. */
export const DEMO_ACCOUNT_PROFILE: DisplayProfile = Object.freeze({
  level: 7,
  progressPercent: 82,
  nextRewardFreeSpins: 10,
  items: Object.freeze({
    reward: ['welcome-free-spins', 'level-up-bonus'],
    notification: ['new-games', 'favourites-tip'],
  }),
})

export const DEMO_ACCOUNT_INITIALS = 'AP'

/**
 * The games that the seeded demo account starts with. The seed keeps only
 * the IDs that the catalogue knows, so a renamed game is left out and never
 * stored.
 */
export const DEMO_ACCOUNT_FAVOURITE_GAME_IDS: readonly string[] = Object.freeze([
  'sweet-bonanza-1000',
  'kings-jackpots',
  '10-001-nights',
])
