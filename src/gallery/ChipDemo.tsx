'use client'

import { useState } from 'react'

import { Chip } from '@/components/ui/Chip'

import { GalleryIcon } from './GalleryIcon'
import styles from './ChipDemo.module.scss'

const demoCategories = ['All', 'New games', 'Slots', 'Table games'] as const

/**
 * Filter chips that select one category, so the gallery can show the
 * selected state move with the pointer and the keyboard.
 */
export function ChipDemo({ label }: { label: string }) {
  const [selected, setSelected] = useState<string>(demoCategories[0])
  return (
    <ul className={styles.row} aria-label={label}>
      {demoCategories.map((category) => (
        <li key={category}>
          <Chip
            selected={category === selected}
            icon={<GalleryIcon name={category === 'All' ? 'grid' : 'star'} />}
            onClick={() => setSelected(category)}
          >
            {category}
          </Chip>
        </li>
      ))}
    </ul>
  )
}
