import { formatBadgeCount } from '@/components/ui/Badge'
import type { Dictionary } from '@/i18n/dictionary'

import type { AccountValues } from './accountDisplay'

export type HeaderText = Dictionary['header']
export type AccountText = Dictionary['account']

/**
 * A text of the dictionary with each `{name}` replaced by its value. A name
 * with no value stays as it is, so a missing value shows in a test.
 */
export function fillTemplate(
  template: string,
  values: Readonly<Record<string, string | number>>,
): string {
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) =>
    name in values ? String(values[name]) : placeholder,
  )
}

/**
 * The name of a control with a count of new items, for example
 * "Rewards, 2 new". A count of 0 leaves the name alone, as the badge hides.
 */
export function describeUnread(text: HeaderText, label: string, count: number): string {
  return count > 0
    ? fillTemplate(text.unreadCount, { label, count: formatBadgeCount(count) })
    : label
}

/**
 * The name of the level link, for example "Rewards, level 7, 82% to the next level".
 */
export function describeLevel(text: HeaderText, values: AccountValues): string {
  return fillTemplate(text.levelLink, { level: values.level, percent: values.progressPercent })
}

/**
 * The text of the next reward, for example "10 FS", or null with no reward.
 */
export function describeNextReward(text: HeaderText, values: AccountValues): string | null {
  return values.nextRewardFreeSpins === null
    ? null
    : fillTemplate(text.freeSpins, { count: values.nextRewardFreeSpins })
}
