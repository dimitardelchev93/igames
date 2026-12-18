import type { ReactNode } from 'react'

import { NavLink } from '@/components/ui/NavLink'
import { getDictionary } from '@/i18n/dictionaryLoader'
import type { Language } from '@/i18n/languages'
import { fillTemplate } from '@/utils/textTemplate'

import { guestAccountDisplay, type AccountDisplay } from '../accountDisplay'
import { headerAddresses, primaryNavigationLinks } from '../headerNavigation'
import { HeaderControls } from './HeaderControls'
import { HeaderWordmark } from './HeaderWordmark'
import styles from './SiteNavigation.module.scss'

/** The brand of the wordmark. It does not change with the language. */
export const wordmarkBrand = 'Test'

export type SiteNavigationProps = Readonly<{
  language: Language
  /** The English address of the page, such as `/casino`. */
  pagePath: string
  /** What the header shows for the visitor. Default: a visitor with no account. */
  account?: AccountDisplay
  /** The slot for the actions of a signed-in account in its panel. */
  accountActions?: ReactNode
  /** The slot for Log in and Create account, in the row and the phone menu. */
  signInActions?: ReactNode
  /**
   * The name of the primary navigation landmark. Default: the dictionary
   * name. A page with more than one copy, such as the gallery, gives each
   * copy its own name.
   */
  navigationLabel?: string
}>

/**
 * The navigation row of each page: the wordmark, the primary links and the
 * controls at the end. The links and the wordmark are server HTML; only the
 * controls with state hydrate.
 */
export function SiteNavigation({
  language,
  pagePath,
  account = guestAccountDisplay,
  accountActions,
  signInActions,
  navigationLabel,
}: SiteNavigationProps) {
  const { header, account: accountText, common } = getDictionary(language)
  const links = primaryNavigationLinks(language, pagePath)
  const addresses = headerAddresses(language)

  return (
    <div className={styles.row}>
      <div className={styles.inner}>
        <HeaderWordmark
          href={addresses.home}
          label={fillTemplate(header.homeLink, { brand: wordmarkBrand })}
        />
        <nav aria-label={navigationLabel ?? header.primaryNavigation} className={styles.primary}>
          <ul className={styles.links}>
            {links.map((link) => (
              <li key={link.key} className={styles.item}>
                <NavLink href={link.href} placement="header" current={link.current}>
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <HeaderControls
          account={account}
          text={header}
          accountText={accountText}
          links={links}
          addresses={addresses}
          depositLabel={common.pageNames.deposit}
          accountActions={accountActions}
          signInActions={signInActions}
        />
      </div>
    </div>
  )
}
