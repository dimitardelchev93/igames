'use client'

import type { MouseEvent } from 'react'

import { Chip } from '@/components/ui/Chip'
import { Rail, RailItem } from '@/components/ui/Rail'
import { ReferenceIcon, type ReferenceIconName } from '@/components/ui/ReferenceIcon'
import { useCatalogue } from '@/features/games/hooks/useCatalogue'
import type { CategoryId } from '@/features/games/types/catalogue'
import { withCategory } from '@/features/games/utils/catalogueFilterChanges'
import { isPlainPrimaryClick } from '@/features/games/utils/linkClicks'

import styles from './CategoryStrip.module.scss'

/**
 * The icon of each category chip, as in the reference. The Roulette and
 * Weekly jackpots chips use the dark chip style, so they use the icons of
 * that style.
 */
const categoryIcons: Readonly<Record<CategoryId, ReferenceIconName>> = {
  all: 'grid',
  recommended: 'star',
  'most-played': 'flame',
  'new-games': 'sparkles',
  blackjack: 'playingCard',
  jackpots: 'crown',
  'baccarat-table': 'dice',
  'blackjack-table': 'casinoChip',
  'roulette-table': 'rouletteWheel',
  roulette: 'rouletteWheel',
  'weekly-jackpots': 'calendarCheckWarm',
}

/**
 * The category chips in one row that scrolls sideways. Each chip is a link
 * to the Games page with its category, so it works with no script; with the
 * script, a click changes the catalogue in place and adds a history entry.
 * The page handles each chip itself, so no chip prefetches its address: a
 * prefetch would load a page that a plain click never opens. The chip of the
 * current category is kept clear of the fade.
 */
export function CategoryStrip() {
  const { catalogue, filters, text, changeFilters, addressFor } = useCatalogue()

  function chooseCategory(event: MouseEvent<HTMLAnchorElement>, category: CategoryId) {
    if (!isPlainPrimaryClick(event)) return
    event.preventDefault()
    if (category !== filters.category) {
      changeFilters((current) => withCategory(current, category))
    }
  }

  return (
    <Rail
      label={text.categoriesLabel}
      fade="end"
      controls={{ previous: text.previousCategories, next: text.nextCategories }}
      keepCurrentClear
      className={styles.rail}
    >
      {catalogue.categories.map((category) => (
        <RailItem key={category.id}>
          <Chip
            href={addressFor(withCategory(filters, category.id))}
            selected={category.id === filters.category}
            icon={<ReferenceIcon name={categoryIcons[category.id] ?? 'grid'} />}
            scroll={false}
            prefetch={false}
            onClick={(event: MouseEvent<HTMLAnchorElement>) => chooseCategory(event, category.id)}
          >
            {category.name}
          </Chip>
        </RailItem>
      ))}
    </Rail>
  )
}
