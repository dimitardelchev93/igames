'use client'

import { useRef, useState, useSyncExternalStore } from 'react'

import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { Dialog } from '@/components/ui/Dialog'
import { Select } from '@/components/ui/Select'

import { ActiveFilters } from './ActiveFilters'
import styles from './FilterFormDemo.module.scss'
import { demoFilterOptions } from './utils/galleryContent'

/**
 * The sidebar demo shows the first four of the shared demo options.
 */
const suppliers = demoFilterOptions.slice(0, 4)
const sortOptions = ['Recommended', 'Newest', 'A to Z'] as const

/**
 * The demo shows the sidebar from a 1100 px window. The catalogue decides
 * its own width; the Dialog contract is the same.
 */
const sidebarQuery = '(min-width: 1100px)'

function subscribeToSidebarQuery(onChange: () => void) {
  const query = window.matchMedia(sidebarQuery)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function useSidebarShown(): boolean {
  return useSyncExternalStore(
    subscribeToSidebarQuery,
    () => window.matchMedia(sidebarQuery).matches,
    () => false,
  )
}

type FilterFieldsProps = Readonly<{
  where: 'sidebar' | 'dialog'
  checked: readonly string[]
  onToggle: (supplier: string) => void
  sort: string
  onSort: (sort: string) => void
}>

function FilterFields({ where, checked, onToggle, sort, onSort }: FilterFieldsProps) {
  return (
    <div className={styles.fields} data-filter-form={where}>
      <fieldset className={styles.options}>
        <legend className={styles.legend}>Suppliers</legend>
        {suppliers.map((supplier) => (
          <Checkbox
            key={supplier}
            name={`supplier-${where}`}
            value={supplier}
            data-filter-control={supplier}
            checked={checked.includes(supplier)}
            onChange={() => onToggle(supplier)}
          >
            {supplier}
          </Checkbox>
        ))}
      </fieldset>
      <Select
        label="Sort"
        name={`sort-${where}`}
        data-filter-control="sort"
        value={sort}
        onChange={(event) => onSort(event.target.value)}
      >
        {sortOptions.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </Select>
    </div>
  )
}

/**
 * One supplier and sort form in three presentations: the whole screen below
 * 600 px, a drawer from 600 px, and a sidebar in the page from 1100 px. When
 * a resize brings the sidebar while the dialog is open, the demo closes the
 * dialog itself, and focus goes to the same control in the sidebar.
 */
export function FilterFormDemo() {
  const sidebarShown = useSidebarShown()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [checked, setChecked] = useState<readonly string[]>(['Demo supplier 2'])
  const [sort, setSort] = useState<string>(sortOptions[0])
  const lastControlRef = useRef<string | null>(null)
  const openerRef = useRef<HTMLButtonElement>(null)
  const sidebarRef = useRef<HTMLElement>(null)

  if (sidebarShown && dialogOpen) {
    setDialogOpen(false)
  }

  const toggle = (supplier: string) =>
    setChecked((current) =>
      current.includes(supplier)
        ? current.filter((item) => item !== supplier)
        : [...current, supplier],
    )
  const focusAfterClose = () => {
    if (!sidebarShown) {
      return openerRef.current
    }
    const name = lastControlRef.current
    const sidebar = sidebarRef.current
    const same = name
      ? sidebar?.querySelector<HTMLElement>(`[data-filter-control="${name}"]`)
      : null
    return same ?? sidebar?.querySelector<HTMLElement>('input, select') ?? null
  }

  return (
    <div className={styles.demo}>
      {sidebarShown ? (
        <aside ref={sidebarRef} aria-label="Filters" className={styles.sidebar}>
          <FilterFields
            where="sidebar"
            checked={checked}
            onToggle={toggle}
            sort={sort}
            onSort={setSort}
          />
        </aside>
      ) : (
        <div className={styles.bar}>
          <Button
            variant="secondary"
            ref={openerRef}
            onClick={() => setDialogOpen(true)}
            aria-haspopup="dialog"
          >
            {`Filters (${checked.length})`}
          </Button>
          <ActiveFilters
            filters={checked}
            onRemove={toggle}
            onClearAll={() => setChecked([])}
            getFallbackFocus={() => openerRef.current}
          />
        </div>
      )}
      <p className={styles.results}>
        Results: {checked.length === 0 ? 'all suppliers' : checked.join(', ')}; sorted by {sort}.
      </p>
      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Filters"
        closeLabel="Close filters"
        placement="screen-then-drawer"
        side="start"
        returnFocus={focusAfterClose}
        actions={
          <Button variant="primary" onClick={() => setDialogOpen(false)}>
            Show results
          </Button>
        }
      >
        <div
          onFocus={(event) => {
            const name = event.target.getAttribute('data-filter-control')
            if (name) {
              lastControlRef.current = name
            }
          }}
        >
          <FilterFields
            where="dialog"
            checked={checked}
            onToggle={toggle}
            sort={sort}
            onSort={setSort}
          />
        </div>
      </Dialog>
    </div>
  )
}
