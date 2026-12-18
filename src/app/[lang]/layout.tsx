import type { Metadata, Viewport } from 'next'
import Script from 'next/script'

import {
  addressCleanupScriptId,
  mergeRepeatedSlashesScript,
} from '@/components/layout/addressCleanup'
import { mainContentId } from '@/config/landmarks'
import { fontVariableClassNames } from '@/fonts/googleFonts'
import { getDictionary } from '@/i18n/getDictionary'
import { languages } from '@/i18n/languages'
import { readRouteLanguage } from '@/i18n/readRouteLanguage'
import '@/sass/global.scss'

/**
 * The root layout of each page. The language is the first segment of the
 * route: the proxy serves English addresses from `/en` and Finnish ones from
 * `/fi`. Each page is prerendered in each language; any other first segment
 * is not a route.
 */
export const dynamicParams = false

export function generateStaticParams() {
  return languages.map((lang) => ({ lang }))
}

export async function generateMetadata({ params }: LayoutProps<'/[lang]'>): Promise<Metadata> {
  const { common } = getDictionary(await readRouteLanguage(params))
  return { title: common.siteTitle, description: common.siteDescription }
}

export const viewport: Viewport = {
  themeColor: '#1a0e24',
  colorScheme: 'dark',
}

export default async function RootLayout({ children, params }: LayoutProps<'/[lang]'>) {
  const language = await readRouteLanguage(params)
  const { common } = getDictionary(language)

  return (
    <html lang={language} className={fontVariableClassNames}>
      <body>
        <Script id={addressCleanupScriptId} strategy="beforeInteractive">
          {mergeRepeatedSlashesScript}
        </Script>
        <a className="skip-link" href={`#${mainContentId}`}>
          {common.skipToContent}
        </a>
        {children}
      </body>
    </html>
  )
}
