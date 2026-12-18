import { gamesPagePath } from '@/config/routes'
import { localizedRoute } from '@/i18n/languageAddress'
import { defaultLanguage } from '@/i18n/languages'

/**
 * The address that the link specimens of the gallery and their tests point
 * to: the English Games page.
 */
export const gamesPageRoute = localizedRoute(gamesPagePath, defaultLanguage)
