import type { ReactNode } from 'react'

import { mainContentId } from '@/config/landmarks'

import styles from './GamesPageShell.module.scss'

type GamesPageShellProps = Readonly<{
  header?: ReactNode
  footer?: ReactNode
  children: ReactNode
}>

export function GamesPageShell({ header, footer, children }: GamesPageShellProps) {
  return (
    <div className={styles.page}>
      <header>{header}</header>
      <main id={mainContentId} className={styles.main} tabIndex={-1}>
        {children}
      </main>
      <footer>{footer}</footer>
    </div>
  )
}
