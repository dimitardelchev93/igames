'use client'

import { useRef } from 'react'

import { Button } from '@/components/ui/Button'
import { FilterChip } from '@/components/ui/FilterChip'
import { useCatalogue } from '@/features/games/hooks/useCatalogue'
import type { SupplierId } from '@/features/games/types/catalogue'
import { withoutSupplier, withoutSuppliers } from '@/features/games/utils/catalogueFilterChanges'
import { fillTemplate } from '@/features/games/utils/catalogueText'

import styles from './ActiveFilterChips.module.scss'

/** "Clear suppliers" shows from this many active filters; one chip removes itself. */
const clearSuppliersFrom = 2

type ActiveFilterChipsProps = Readonly<{
  /** The control that takes focus when the last chip goes: the Filters button. */
  getFallbackFocus: () => HTMLElement | null
}>

/**
 * A chip for each checked supplier, in list order, above the results where
 * the sidebar is absent. The chips wrap. After a chip goes, focus moves to
 * the next chip, or the previous one, or the Filters button.
 */
export function ActiveFilterChips({ getFallbackFocus }: ActiveFilterChipsProps) {
  const { catalogue, filters, text, changeFilters } = useCatalogue()
  const removeButtons = useRef(new Map<SupplierId, HTMLButtonElement>())
  const suppliers = catalogue.suppliers.filter(({ id }) => filters.suppliers.includes(id))

  if (suppliers.length === 0) return null

  function focusAfterChange(supplier: SupplierId | undefined) {
    requestAnimationFrame(() => {
      ;((supplier ? removeButtons.current.get(supplier) : null) ?? getFallbackFocus())?.focus()
    })
  }

  return (
    <div className={styles.chips}>
      <ul className={styles.list} aria-label={text.activeFilters}>
        {suppliers.map((supplier, index) => (
          <li key={supplier.id}>
            <FilterChip
              label={supplier.name}
              removeLabel={fillTemplate(text.removeFilter, { name: supplier.name })}
              onRemove={() => {
                const next = suppliers[index + 1] ?? suppliers[index - 1]
                changeFilters((current) => withoutSupplier(current, supplier.id))
                focusAfterChange(next?.id)
              }}
              removeButtonProps={{
                ref: (button: HTMLButtonElement | null) => {
                  if (button) removeButtons.current.set(supplier.id, button)
                  else removeButtons.current.delete(supplier.id)
                },
              }}
            />
          </li>
        ))}
      </ul>
      {suppliers.length >= clearSuppliersFrom ? (
        <Button
          variant="secondary"
          onClick={() => {
            changeFilters(withoutSuppliers)
            focusAfterChange(undefined)
          }}
        >
          {text.clearSuppliers}
        </Button>
      ) : null}
    </div>
  )
}
