'use client'

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type Ref,
} from 'react'

import { joinClassNames } from '@/utils/classNames'

import styles from './Popover.module.scss'
import { useFocusFallback } from './useFocusFallback'

/**
 * The props that the caller spreads on its trigger button. With the native
 * popover API the button opens and closes the panel before hydration.
 */
export type PopoverTriggerProps = Readonly<{
  ref: Ref<HTMLButtonElement>
  /** Left out in an engine without the popover API, where script opens the panel. */
  popoverTarget?: string
  'aria-expanded': boolean
  'aria-controls': string
  onClick: () => void
}>

export type PopoverProps = Readonly<{
  /** The visible title of the panel, which is also its accessible name. */
  title: string
  /** Draws the button that opens the panel, with the props it must take. */
  renderTrigger: (trigger: PopoverTriggerProps) => ReactNode
  /** Called each time the panel opens or closes. */
  onOpenChange?: (open: boolean) => void
  /**
   * The element that gets focus when the panel closes while its trigger is
   * not in the layout, for example after a resize hid it. Without it, focus
   * returns only to a trigger in the layout.
   */
  returnFocus?: () => HTMLElement | null
  /** The panel content. */
  children: ReactNode
  className?: string
}>

/**
 * The attribute that marks a panel that the component has placed below its
 * trigger. Before that, the panel shows in the middle of the window.
 */
export const popoverPlacedAttribute = 'data-placed'

/**
 * The attribute of an open panel in an engine without the popover API.
 */
export const popoverFallbackOpenAttribute = 'data-open'

/**
 * Whether the engine has the popover API. The support list includes engines
 * without it; there the component opens the panel itself.
 */
export function supportsNativePopover(): boolean {
  return typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype
}

function subscribeToNothing(): () => void {
  return () => {}
}

/** The server HTML assumes the popover API: the trigger works before hydration. */
function assumeNativePopover(): boolean {
  return true
}

function readPixels(element: Element, property: string): number {
  return Number.parseFloat(getComputedStyle(element).getPropertyValue(property)) || 0
}

function isRendered(element: HTMLElement): boolean {
  return element.getClientRects().length > 0
}

/**
 * Puts the panel below its trigger, with its end edge at the end edge of the
 * trigger. The stylesheet keeps the start edge inside the page gutter and
 * limits the block size to the room below the trigger, where the panel
 * scrolls inside itself. No size of the panel is read, so the place is set
 * before the panel shows.
 */
function placeBelowTrigger(panel: HTMLElement, trigger: HTMLElement) {
  const root = document.documentElement
  const gutter = readPixels(root, '--layout-gutter')
  const gap = readPixels(root, '--space-sm')
  const triggerBox = trigger.getBoundingClientRect()
  const inlineEnd = Math.max(gutter, root.clientWidth - triggerBox.right)
  panel.style.setProperty('--popover-inline-end', `${inlineEnd}px`)
  panel.style.setProperty('--popover-block-start', `${triggerBox.bottom + gap}px`)
  panel.setAttribute(popoverPlacedAttribute, '')
}

/**
 * What `usePopover` takes: the change of the open state, and the element
 * that gets focus when the panel closes while its trigger is not in the
 * layout, for example after a resize hid it. Without it, focus returns only
 * to a trigger in the layout.
 */
export type PopoverOptions = Readonly<{
  onOpenChange?: (open: boolean) => void
  returnFocus?: () => HTMLElement | null
}>

/**
 * What `PopoverPanel` takes from `usePopover`.
 */
export type PopoverPanelBinding = Readonly<{
  panelRef: Ref<HTMLDivElement>
  /** The title takes focus when the panel content removes the focused control. */
  titleRef: Ref<HTMLParagraphElement>
  id: string
  titleId: string
  isNative: boolean
  open: boolean
}>

export type PopoverControl = Readonly<{
  trigger: PopoverTriggerProps
  panel: PopoverPanelBinding
  open: boolean
  /** Closes the panel, for example when an action in it opens a dialog. */
  close: () => void
}>

/**
 * The behaviour of a panel that opens below its trigger button: the wheel,
 * rewards, info centre and account panels of the header. The panel is a
 * non-modal dialog in the top layer. Escape and a click outside close it,
 * and focus returns to the trigger. The trigger reports the expanded state.
 * A resize or a scroll keeps the panel at its trigger, and the panel closes
 * when its trigger leaves the layout. In an engine without the popover API
 * the hook opens, closes and dismisses the panel itself, and the panel and
 * its trigger leave out the popover attributes, so only one of the two ways
 * acts.
 *
 * The trigger and the panel can be in different places of the page: a row
 * of triggers can keep its hidden panels after it, so the visible row is
 * short in the HTML and the browser never paints half of it.
 */
export function usePopover({ onOpenChange, returnFocus }: PopoverOptions = {}): PopoverControl {
  const panelId = useId()
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLParagraphElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  useFocusFallback(panelRef, titleRef, open)
  const isNative = useSyncExternalStore(
    subscribeToNothing,
    supportsNativePopover,
    assumeNativePopover,
  )
  const onOpenChangeRef = useRef(onOpenChange)
  const returnFocusRef = useRef(returnFocus)

  useEffect(() => {
    onOpenChangeRef.current = onOpenChange
    returnFocusRef.current = returnFocus
  }, [onOpenChange, returnFocus])

  const reportOpen = useCallback((nextOpen: boolean) => {
    setOpen(nextOpen)
    onOpenChangeRef.current?.(nextOpen)
  }, [])

  const returnFocusToTrigger = useCallback(() => {
    const panel = panelRef.current
    const trigger = triggerRef.current
    const active = document.activeElement
    const triggerLostFocus = active === trigger && trigger !== null && !isRendered(trigger)
    const focusWasInside =
      active === document.body || triggerLostFocus || (panel !== null && panel.contains(active))
    if (!focusWasInside) {
      return
    }
    const target = trigger && isRendered(trigger) ? trigger : returnFocusRef.current?.()
    target?.focus()
  }, [])

  const closePanel = useCallback(() => {
    const panel = panelRef.current
    if (!panel) {
      return
    }
    if (isNative) {
      if (panel.matches(':popover-open')) {
        panel.hidePopover()
      }
      return
    }
    returnFocusToTrigger()
    reportOpen(false)
  }, [isNative, reportOpen, returnFocusToTrigger])

  useEffect(() => {
    const panel = panelRef.current
    if (!panel || !isNative) {
      return
    }
    const placeBeforeShow = (event: Event) => {
      const trigger = triggerRef.current
      if ((event as ToggleEvent).newState === 'open' && trigger) {
        placeBelowTrigger(panel, trigger)
      }
    }
    const followToggle = (event: Event) => {
      const isOpen = (event as ToggleEvent).newState === 'open'
      if (!isOpen) {
        panel.removeAttribute(popoverPlacedAttribute)
        returnFocusToTrigger()
      }
      reportOpen(isOpen)
    }
    panel.addEventListener('beforetoggle', placeBeforeShow)
    panel.addEventListener('toggle', followToggle)
    if (panel.matches(':popover-open')) {
      reportOpen(true)
    }
    return () => {
      panel.removeEventListener('beforetoggle', placeBeforeShow)
      panel.removeEventListener('toggle', followToggle)
    }
  }, [isNative, reportOpen, returnFocusToTrigger])

  useLayoutEffect(() => {
    const panel = panelRef.current
    const trigger = triggerRef.current
    if (!open || !panel || !trigger) {
      return
    }
    let frame = 0
    const keepPlaced = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (isRendered(trigger)) {
          placeBelowTrigger(panel, trigger)
        } else {
          closePanel()
        }
      })
    }
    if (!isRendered(trigger)) {
      closePanel()
      return
    }
    placeBelowTrigger(panel, trigger)
    const triggerSize = new ResizeObserver(keepPlaced)
    triggerSize.observe(trigger)
    window.addEventListener('resize', keepPlaced)
    window.addEventListener('scroll', keepPlaced, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      triggerSize.disconnect()
      window.removeEventListener('resize', keepPlaced)
      window.removeEventListener('scroll', keepPlaced)
    }
  }, [open, closePanel])

  useEffect(() => {
    if (isNative || !open) {
      return
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closePanel()
      }
    }
    const closeOnPressOutside = (event: PointerEvent) => {
      const target = event.target
      if (
        target instanceof Node &&
        !panelRef.current?.contains(target) &&
        !triggerRef.current?.contains(target)
      ) {
        closePanel()
      }
    }
    document.addEventListener('keydown', closeOnEscape)
    document.addEventListener('pointerdown', closeOnPressOutside)
    return () => {
      document.removeEventListener('keydown', closeOnEscape)
      document.removeEventListener('pointerdown', closeOnPressOutside)
    }
  }, [isNative, open, closePanel])

  useLayoutEffect(() => {
    const panel = panelRef.current
    return () => {
      if (panel && supportsNativePopover() && panel.matches(':popover-open')) {
        panel.hidePopover()
      }
    }
  }, [])

  const toggleWithoutNativeSupport = () => {
    if (isNative) {
      return
    }
    if (open) {
      closePanel()
    } else {
      reportOpen(true)
    }
  }

  return {
    open,
    close: closePanel,
    trigger: {
      ref: triggerRef,
      ...(isNative ? { popoverTarget: panelId } : {}),
      'aria-expanded': open,
      'aria-controls': panelId,
      onClick: toggleWithoutNativeSupport,
    },
    panel: { panelRef, titleRef, id: panelId, titleId, isNative, open },
  }
}

type PopoverPanelProps = PopoverPanelBinding &
  Readonly<{
    /** The visible title of the panel, which is also its accessible name. */
    title: string
    children: ReactNode
    className?: string
  }>

/**
 * The panel of `usePopover`, with its title. It takes the `panel` binding of
 * the hook as props: `<PopoverPanel {...control.panel} title="…">`.
 */
export function PopoverPanel({
  panelRef,
  titleRef,
  id,
  titleId,
  isNative,
  open,
  title,
  children,
  className,
}: PopoverPanelProps) {
  return (
    <div
      ref={panelRef}
      id={id}
      popover={isNative ? 'auto' : undefined}
      role="dialog"
      aria-labelledby={titleId}
      className={joinClassNames(styles.panel, className)}
      {...(!isNative && open ? { [popoverFallbackOpenAttribute]: '' } : {})}
    >
      <p id={titleId} ref={titleRef} className={styles.title} tabIndex={-1}>
        {title}
      </p>
      {children}
    </div>
  )
}

/**
 * A trigger button and its panel, one after the other. See `usePopover`.
 */
export function Popover({
  title,
  renderTrigger,
  onOpenChange,
  returnFocus,
  children,
  className,
}: PopoverProps) {
  const control = usePopover({ onOpenChange, returnFocus })
  return (
    <>
      {renderTrigger(control.trigger)}
      <PopoverPanel {...control.panel} title={title} className={className}>
        {children}
      </PopoverPanel>
    </>
  )
}
