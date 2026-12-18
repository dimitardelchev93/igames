import { render } from '@testing-library/react'
import type { ReactElement } from 'react'

import { getDictionary } from '@/i18n/dictionaryLoader'
import type { Language } from '@/i18n/languages'

import { SiteAccountProvider } from '../[lang]/SiteAccountProvider'

/**
 * Renders a page inside the account provider of its language layout, as
 * the site does. With no account server in a unit test, the account state
 * stays unknown and the page shows the guest preview with no account action.
 */
export function renderInLayout(page: ReactElement, language: Language = 'en') {
  return render(
    <SiteAccountProvider language={language} text={getDictionary(language).account}>
      {page}
    </SiteAccountProvider>,
  )
}
