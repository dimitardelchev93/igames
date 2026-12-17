import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'

import { mainContentId } from '@/config/landmarks'
import { fontVariableClassNames } from '@/fonts/googleFonts'
import '@/sass/global.scss'

export const metadata: Metadata = {
  title: 'Casino Games',
  description: 'Browse the games catalogue.',
}

export const viewport: Viewport = {
  themeColor: '#1a0e24',
  colorScheme: 'dark',
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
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
