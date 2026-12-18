'use client'

import type { MouseEvent, ReactNode } from 'react'

export type ArticleDisclosureProps = Readonly<{
  className?: string
  summaryClassName?: string
  /** The label of the summary, which names both states. */
  summary: ReactNode
  initiallyOpen: boolean
  children: ReactNode
}>

/**
 * Read less follows the open text, so closing the text moves it up by the
 * height of the text. The page scrolls by the same distance, so the summary
 * stays where the reader pressed it, with the closed card above it.
 */
function closeInPlace(event: MouseEvent<HTMLElement>) {
  const summary = event.currentTarget
  const details = summary.parentElement
  if (event.defaultPrevented || !(details instanceof HTMLDetailsElement) || !details.open) return
  event.preventDefault()
  const before = summary.getBoundingClientRect().top
  details.open = false
  const moved = summary.getBoundingClientRect().top - before
  if (moved !== 0) window.scrollBy({ top: moved, behavior: 'instant' })
}

/**
 * The native disclosure of an article card. It opens and closes with no
 * script; after hydration, closing it keeps Read less in place on the screen.
 */
export function ArticleDisclosure({
  className,
  summaryClassName,
  summary,
  initiallyOpen,
  children,
}: ArticleDisclosureProps) {
  return (
    <details className={className} open={initiallyOpen}>
      <summary className={summaryClassName} onClick={closeInPlace}>
        {summary}
      </summary>
      {children}
    </details>
  )
}
