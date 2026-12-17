'use client'

import { useRef } from 'react'

import { Button } from '@/components/ui/Button'
import { FilterChip } from '@/components/ui/FilterChip'

import styles from './ActiveFilters.module.scss'

type ActiveFiltersProps = Readonly<{
  filters: readonly string[]
  onRemove: (filter: string) => void
  onClearAll: () => void
  /** The control that takes focus when the last filter goes. */
  getFallbackFocus: () => HTMLElement | null
}>

/**
 * The active filters above the results, with "Clear all". When a filter goes,
 * focus moves to the next remove button, or the previous one, or to the
 * fallback control, so the keyboard user stays in place.
 */
export function ActiveFilters({
  filters,
  onRemove,
  onClearAll,
  getFallbackFocus,
}: ActiveFiltersProps) {
  const removeButtons = useRef(new Map<string, HTMLButtonElement>())

  const remove = (filter: string, index: number) => {
    const next = filters[index + 1] ?? filters[index - 1]
    onRemove(filter)
    requestAnimationFrame(() => {
      ;(next ? removeButtons.current.get(next) : getFallbackFocus())?.focus()
    })
  }
  const clearAll = () => {
    onClearAll()
    requestAnimationFrame(() => getFallbackFocus()?.focus())
  }

  if (filters.length === 0) {
    return null
  }
  return (
    <div className={styles.bar}>
      <ul className={styles.list} aria-label="Active filters">
        {filters.map((filter, index) => (
          <li key={filter}>
            <FilterChip
              label={filter}
              onRemove={() => remove(filter, index)}
              removeButtonProps={{
                ref: (button: HTMLButtonElement | null) => {
                  if (button) {
                    removeButtons.current.set(filter, button)
                  } else {
                    removeButtons.current.delete(filter)
                  }
                },
              }}
            />
          </li>
        ))}
      </ul>
      <Button variant="secondary" onClick={clearAll}>
        Clear all
      </Button>
    </div>
  )
}
