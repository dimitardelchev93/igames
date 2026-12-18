'use client'

import { useRef, useState } from 'react'

import { Button } from '@/components/ui/Button'

import { ActiveFilters } from './ActiveFilters'
import styles from './ActiveFilters.module.scss'
import { longFinnishLabels } from './utils/galleryContent'

const startFilters = ['Slots', 'Demo supplier 2', longFinnishLabels.word] as const

/**
 * Active filters with their own state, so the gallery can show remove and
 * "Clear all" with the pointer and the keyboard.
 */
export function ActiveFiltersDemo() {
  const [filters, setFilters] = useState<readonly string[]>(startFilters)
  const resetRef = useRef<HTMLButtonElement>(null)
  return (
    <div className={styles.bar}>
      <ActiveFilters
        filters={filters}
        onRemove={(filter) => setFilters((current) => current.filter((item) => item !== filter))}
        onClearAll={() => setFilters([])}
        getFallbackFocus={() => resetRef.current}
      />
      <Button variant="secondary" ref={resetRef} onClick={() => setFilters(startFilters)}>
        Reset the demo
      </Button>
    </div>
  )
}
