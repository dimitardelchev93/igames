import 'server-only'

import { ALIAS_PATTERN } from '@/features/account/api/contract'

/**
 * An alias is stored in lower case, so `Lucky` and `lucky` are one alias.
 * Only ASCII letters, digits, `-` and `_` pass, so an email address (with
 * `@`) and a real name with spaces cannot be an alias.
 */
export function normalizeAlias(text: string): string {
  return text.toLowerCase()
}

export function isAlias(text: string): boolean {
  return ALIAS_PATTERN.test(text)
}

const ALIAS_PART_SEPARATOR = /[-_]+/

/**
 * The two initials of an alias, in upper case: the first character of the
 * first two parts when the alias has `-` or `_` between parts, and else its
 * first two characters. `lucky-star` gives LS and `player7` gives PL.
 */
export function initialsFromAlias(alias: string): string {
  const parts = alias.split(ALIAS_PART_SEPARATOR).filter((part) => part.length > 0)
  const [firstPart = alias, secondPart] = parts
  const initials = secondPart ? `${firstPart[0]}${secondPart[0]}` : firstPart.slice(0, 2)
  return initials.toUpperCase()
}
