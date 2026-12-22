'use client'

import { type RefObject, useEffect, useRef, useState } from 'react'

import {
  filtersButtonControlName,
  findFilterControl,
  readFilterControlName,
} from '@/features/games/utils/filterControls'

function isShown(element: HTMLElement | null): element is HTMLElement {
  return element !== null && element.getClientRects().length > 0
}

function hasLostFocus(): boolean {
  const active = document.activeElement
  return !(active instanceof HTMLElement) || active === document.body || !isShown(active)
}

/**
 * Whether focus left a control on purpose: it moved to another element, or
 * the control still shows, as after a click on the page background or a
 * switch to another window. A control that a resize hides keeps its claim.
 */
function leftOnPurpose(event: FocusEvent): boolean {
  return (
    event.relatedTarget !== null || !(event.target instanceof HTMLElement) || isShown(event.target)
  )
}

/**
 * The control in the sidebar with the name of the control that had focus
 * last, or the first control of the sidebar.
 */
function sameControlIn(sidebar: HTMLElement | null, name: string | null): HTMLElement | null {
  const named = name && name !== filtersButtonControlName ? findFilterControl(sidebar, name) : null
  return named ?? sidebar?.querySelector<HTMLElement>('input, select, button') ?? null
}

type FilterPresentationParts = Readonly<{
  /** The permanent sidebar. A container query shows it from the filters-sidebar breakpoint. */
  sidebar: RefObject<HTMLElement | null>
  /** The Filters button, shown where the sidebar is absent. */
  filtersButton: RefObject<HTMLElement | null>
  filterFormOpen: boolean
  closeFilterForm: () => void
}>

/**
 * Keeps focus sensible when a resize changes the presentation of the filter
 * form. The presentation itself comes from CSS, so the server HTML is right
 * at each width and nothing moves at hydration; this hook only follows it.
 * When the sidebar comes, an open dialog closes and focus goes to the same
 * control in the sidebar. When the sidebar goes and takes the focused
 * control with it, focus goes to the Filters button. Focus moves only when a
 * filter control had it, so a reader who never used the filters keeps focus
 * where it was. The form never opens by itself.
 *
 * The page scroll stays with the browser, and its scroll anchoring keeps the
 * place where the engine supports it. No script moves the page at a resize:
 * a phone browser sends a resize when its bars collapse in the middle of a
 * scroll, and a page move then stops the scroll and pulls it back.
 */
export function useFilterPresentation({
  sidebar,
  filtersButton,
  filterFormOpen,
  closeFilterForm,
}: FilterPresentationParts) {
  /** Null until the first measurement, which is the starting state and moves no focus. */
  const [sidebarShown, setSidebarShown] = useState<boolean | null>(null)
  const lastControlName = useRef<string | null>(null)
  /** True while a filter control has focus, or had it until a resize hid it. */
  const filterControlHasFocus = useRef(false)
  const previousSidebarShown = useRef<boolean | null>(null)

  useEffect(() => {
    const element = sidebar.current
    if (!element || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => setSidebarShown(isShown(element)))
    observer.observe(element)
    return () => observer.disconnect()
  }, [sidebar])

  useEffect(() => {
    function rememberControl(event: FocusEvent) {
      const name = readFilterControlName(event.target instanceof Element ? event.target : null)
      filterControlHasFocus.current = name !== null
      if (name) lastControlName.current = name
    }
    function forgetControl(event: FocusEvent) {
      if (leftOnPurpose(event)) filterControlHasFocus.current = false
    }
    document.addEventListener('focusin', rememberControl)
    document.addEventListener('focusout', forgetControl)
    return () => {
      document.removeEventListener('focusin', rememberControl)
      document.removeEventListener('focusout', forgetControl)
    }
  }, [])

  useEffect(() => {
    const previous = previousSidebarShown.current
    previousSidebarShown.current = sidebarShown
    if (previous === null || sidebarShown === null || previous === sidebarShown) return

    if (sidebarShown && filterFormOpen) {
      closeFilterForm()
      return
    }
    if (!filterControlHasFocus.current || !hasLostFocus()) return
    const target = sidebarShown
      ? sameControlIn(sidebar.current, lastControlName.current)
      : filtersButton.current
    target?.focus()
  }, [closeFilterForm, filterFormOpen, filtersButton, sidebar, sidebarShown])

  /**
   * The element that gets focus when the filter dialog closes: the same
   * control in the sidebar when a resize has shown it, else the Filters
   * button.
   */
  function focusAfterDialog(): HTMLElement | null {
    return isShown(sidebar.current)
      ? sameControlIn(sidebar.current, lastControlName.current)
      : filtersButton.current
  }

  return { focusAfterDialog }
}
