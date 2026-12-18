import type { Metadata } from 'next'
import Script from 'next/script'
import { headers } from 'next/headers'

import {
  addressCleanupScriptId,
  mergeRepeatedSlashesScript,
} from '@/components/layout/addressCleanup'
import { mainContentId } from '@/config/landmarks'
import { NotFoundPage } from '@/features/not-found/components/NotFoundPage'
import { fontVariableClassNames } from '@/fonts/googleFonts'
import { getDictionary } from '@/i18n/dictionaryLoader'
import { languageRequestHeader, readRequestLanguage } from '@/i18n/languageRequestHeader'
import '@/sass/global.scss'

export { viewport } from './[lang]/layout'

/**
 * The 404 page of each address that no route matches. The root layout is
 * under the language segment, so the not-found page of a segment cannot
 * serve these addresses; this file has its own document. The proxy passes
 * the language of the address in a request header.
 */
async function notFoundLanguage() {
  return readRequestLanguage((await headers()).get(languageRequestHeader))
}

export async function generateMetadata(): Promise<Metadata> {
  const { common } = getDictionary(await notFoundLanguage())
  return { title: common.notFoundHeading, description: common.siteDescription }
}

export default async function GlobalNotFound() {
  const language = await notFoundLanguage()
  return (
    <html lang={language} className={fontVariableClassNames}>
      <body>
        <Script id={addressCleanupScriptId} strategy="beforeInteractive">
          {mergeRepeatedSlashesScript}
        </Script>
        <a className="skip-link" href={`#${mainContentId}`}>
          {getDictionary(language).common.skipToContent}
        </a>
        <NotFoundPage language={language} />
      </body>
    </html>
  )
}
