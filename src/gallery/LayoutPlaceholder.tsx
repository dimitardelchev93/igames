import type { CSSProperties, ReactNode } from 'react'

import { joinClassNames } from '@/utils/classNames'

import styles from './LayoutPlaceholder.module.scss'

type LayoutPlaceholderProps = Readonly<{
  label: string
  blockSize: number
  /** Shows the inner column of a window-wide region. */
  inset?: 'column' | 'column-start'
  /** Shows the block only in sidebar mode, or only without the sidebar. */
  presence?: 'with-sidebar' | 'without-sidebar'
  children?: ReactNode
}>

const insetClassNames = {
  column: styles.insetColumn,
  'column-start': styles.insetColumnStart,
} as const

const presenceClassNames = {
  'with-sidebar': styles.withSidebar,
  'without-sidebar': styles.withoutSidebar,
} as const

/**
 * A labelled block of a fixed height that stands in for the content of one
 * layout slot.
 */
export function LayoutPlaceholder({
  label,
  blockSize,
  inset,
  presence,
  children,
}: LayoutPlaceholderProps) {
  const className = joinClassNames(styles.placeholder, presence ? presenceClassNames[presence] : '')
  const style = { '--placeholder-block-size': `${blockSize}px` } as CSSProperties

  return (
    <div className={className} style={style}>
      <div className={inset ? insetClassNames[inset] : styles.label} data-placeholder-inner="">
        {children ?? <p>{label}</p>}
      </div>
    </div>
  )
}
