'use client'

import type { Ref } from 'react'

import { useCatalogue } from '@/features/games/hooks/useCatalogue'

import styles from './FilterSidebar.module.scss'
import { SortSelect } from './SortSelect'
import { SupplierOptions } from './SupplierOptions'

type FilterSidebarProps = Readonly<{ sidebarRef: Ref<HTMLElement> }>

/**
 * The permanent filter form beside the results, as in the reference: the
 * suppliers in a list that scrolls inside itself, then the sort order. A
 * container query shows it from the filters-sidebar breakpoint; below it the
 * sidebar is not rendered, so the controls exist once at each width.
 */
export function FilterSidebar({ sidebarRef }: FilterSidebarProps) {
  const { text } = useCatalogue()
  return (
    <aside ref={sidebarRef} aria-label={text.filters} className={styles.sidebar}>
      <SupplierOptions presentation="sidebar" />
      <SortSelect className={styles.sort} />
    </aside>
  )
}
