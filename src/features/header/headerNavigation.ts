import type { Route } from 'next'

import { gamesPagePath, homePagePath, simplePages } from '@/config/routes'
import { getDictionary } from '@/i18n/dictionaryLoader'
import { localizedRoute } from '@/i18n/languageAddress'
import type { Language } from '@/i18n/languages'

/**
 * A link of the primary navigation: the same links show in the header row
 * and in the phone menu.
 */
export type NavigationLink = Readonly<{
  key: 'casino' | 'sports' | 'liveCasino' | 'rewards'
  label: string
  href: Route
  current: boolean
}>

/**
 * The English path of each primary link, in the order of the reference.
 */
const primaryLinkPaths = [
  ['casino', gamesPagePath],
  ['sports', simplePages.sports.path],
  ['liveCasino', simplePages.liveCasino.path],
  ['rewards', simplePages.rewards.path],
] as const satisfies readonly (readonly [NavigationLink['key'], string])[]

/**
 * The primary links in a language. The link whose page is `pagePath` (an
 * English path such as `/casino`) is the current page.
 */
export function primaryNavigationLinks(language: Language, pagePath: string): NavigationLink[] {
  const { header, common } = getDictionary(language)
  const labels: Record<NavigationLink['key'], string> = {
    casino: header.casino,
    sports: common.pageNames.sports,
    liveCasino: common.pageNames.liveCasino,
    rewards: common.pageNames.rewards,
  }
  return primaryLinkPaths.map(([key, path]) => ({
    key,
    label: labels[key],
    href: localizedRoute(path, language),
    current: path === pagePath,
  }))
}

/**
 * The addresses that the header uses beside the primary links.
 */
export type HeaderAddresses = Readonly<{
  home: Route
  deposit: Route
  rewards: Route
  infoCentre: Route
  profile: Route
}>

export function headerAddresses(language: Language): HeaderAddresses {
  return {
    home: localizedRoute(homePagePath, language),
    deposit: localizedRoute(simplePages.deposit.path, language),
    rewards: localizedRoute(simplePages.rewards.path, language),
    infoCentre: localizedRoute(simplePages.infoCentre.path, language),
    profile: localizedRoute(simplePages.profile.path, language),
  }
}
