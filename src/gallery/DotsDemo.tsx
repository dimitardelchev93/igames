'use client'

import { useState } from 'react'

import { CarouselDots, type CarouselDotsTone } from '@/components/ui/CarouselDots'

import styles from './DotsDemo.module.scss'

const dotLabels = {
  en: (index: number, count: number) => `Slide ${index + 1} of ${count}`,
  fi: (index: number, count: number) => `Dia ${index + 1}/${count}`,
} as const

type DotsDemoProps = Readonly<{
  label: string
  tone: CarouselDotsTone
  language?: keyof typeof dotLabels
  count?: number
}>

/**
 * Dots with their own current slide, so the gallery can show selection with
 * the pointer and the keyboard. A real rail owns this state.
 */
export function DotsDemo({ label, tone, language = 'en', count = 4 }: DotsDemoProps) {
  const [current, setCurrent] = useState(0)
  const getDotLabel = dotLabels[language]
  return (
    <div className={styles.demo}>
      <CarouselDots
        label={label}
        tone={tone}
        count={count}
        current={current}
        onSelect={setCurrent}
        getDotLabel={getDotLabel}
      />
      <p className={styles.status}>Current: {getDotLabel(current, count)}</p>
    </div>
  )
}
