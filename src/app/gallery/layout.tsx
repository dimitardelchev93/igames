import type { ReactNode } from 'react'

import { mainContentId } from '@/config/landmarks'
import { fontVariableClassNames } from '@/fonts/googleFonts'
import '@/sass/global.scss'

export { viewport } from '../[lang]/layout'

/**
 * The root layout of the component gallery. The pages of the site have their
 * root layout under the language segment, so the gallery, which is only in
 * the gallery build, has its own. It is in English.
 */
export default function GalleryRootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={fontVariableClassNames}>
      <body>
        <a className="skip-link" href={`#${mainContentId}`}>
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  )
}
