'use client'

import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react'

import { joinClassNames } from '@/utils/classNames'

import styles from './Dialog.module.scss'
import { bringIntoSight, trackViewRoom } from './dialogViewRoom'
import { IconButton } from './IconButton'
import { lockDocumentScroll } from './scrollLock'
import { useFocusFallback } from './useFocusFallback'

/**
 * center: a box in the middle of the window (account UI, game details).
 * drawer: a full-height panel at one side (phone menu).
 * sheet-then-drawer: a bottom sheet of at most 90% of the window height below
 * the filters-drawer breakpoint, and a drawer from it.
 * screen-then-drawer: the whole usable screen below the filters-drawer
 * breakpoint, and a drawer from it (the filter form).
 */
export type DialogPlacement = 'center' | 'drawer' | 'sheet-then-drawer' | 'screen-then-drawer'

/** The side of a drawer: the inline start or the inline end of the window. */
export type DialogSide = 'start' | 'end'

/**
 * The attribute that marks the control of a view that takes focus when the
 * dialog opens or its view changes. With no marked control, the title takes
 * focus.
 */
export const dialogFocusAttribute = 'data-autofocus'

export type DialogProps = Readonly<{
  open: boolean
  /** Called when the dialog closes: close button, Escape or backdrop. */
  onClose: () => void
  /**
   * Called on Escape in place of a close: the dialog stays open, for example
   * to go back from a second view to the first. The close button and the
   * backdrop still close it. A browser can refuse to keep the dialog open on
   * a second Escape in a row with no other key or click between them; the
   * dialog then closes as usual.
   */
  onEscape?: () => void
  /** The visible title, which is also the accessible name of the dialog. */
  title: string
  /** The accessible name of the close button, for example "Close". */
  closeLabel: string
  placement: DialogPlacement
  /** The side of a drawer placement. Default: end. */
  side?: DialogSide
  /**
   * Whether a click on the backdrop closes the dialog. Default: true. A form
   * with typed text sets false, so that a stray click loses nothing.
   */
  closeOnBackdropClick?: boolean
  /**
   * The view. To show another view in the same dialog, change the title and
   * the children while it stays open: focus then moves to the new view.
   */
  children: ReactNode
  /**
   * Actions below the view, for example "Show results". They do not scroll
   * with the view, so they stay in sight on a short window and above a phone
   * keyboard.
   */
  actions?: ReactNode
  /**
   * Called when the dialog closes. It returns the element that gets focus,
   * for example the same control in a sidebar that a resize has shown, or
   * null to leave focus where the browser puts it. Without it, focus returns
   * to the element that opened the dialog.
   */
  returnFocus?: () => HTMLElement | null
}>

const focusableSelector = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'audio[controls]',
  'video[controls]',
  'summary',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

function isRendered(element: HTMLElement): boolean {
  return element.getClientRects().length > 0
}

/**
 * The elements that Tab reaches inside this dialog, in order. Controls of a
 * dialog nested in its content belong to that dialog, not to this one.
 */
export function findTabbableElements(dialog: HTMLDialogElement): HTMLElement[] {
  return [...dialog.querySelectorAll<HTMLElement>(focusableSelector)].filter(
    (element) => element.closest('dialog') === dialog && isRendered(element),
  )
}

/**
 * The control that Tab or Shift+Tab reaches from an element of the dialog
 * that is not in its list, such as a scrolling view that Firefox lets Tab
 * reach: the next one after it in the document, or the last one before it.
 */
function findNextTabbable(
  tabbable: readonly HTMLElement[],
  from: HTMLElement,
  backwards: boolean,
): HTMLElement | undefined {
  if (backwards) {
    return tabbable.findLast(
      (element) =>
        Boolean(from.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_PRECEDING) &&
        !element.contains(from),
    )
  }
  return tabbable.find((element) =>
    Boolean(from.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING),
  )
}

function CloseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path
        d="M5 5l10 10M15 5L5 15"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  )
}

/**
 * The part of the window that is not under a phone keyboard, as a CSS
 * length on the dialog. Where the browser has no visual viewport, the CSS
 * falls back to the dynamic window height.
 */
const visibleHeightProperty = '--dialog-visible-block-size'

function trackVisibleHeight(dialog: HTMLDialogElement): () => void {
  const viewport = window.visualViewport
  if (!viewport) {
    return () => undefined
  }
  const update = () => dialog.style.setProperty(visibleHeightProperty, `${viewport.height}px`)
  update()
  viewport.addEventListener('resize', update)
  return () => {
    viewport.removeEventListener('resize', update)
    dialog.style.removeProperty(visibleHeightProperty)
  }
}

/**
 * Moves focus to the marked control of the current view, or to the title.
 */
function focusCurrentView(dialog: HTMLDialogElement, title: HTMLElement | null) {
  const marked = [
    ...dialog.querySelectorAll<HTMLElement>(`[${dialogFocusAttribute}], [autofocus]`),
  ].find((element) => element.closest('dialog') === dialog && isRendered(element))
  ;(marked ?? title)?.focus()
}

/**
 * A modal dialog on the native dialog element, in the top layer. One dialog
 * is open at a time. It moves focus to its view, keeps Tab and Shift+Tab
 * inside, closes with Escape (or calls `onEscape`), the close button or a click on the backdrop,
 * locks the page scroll and returns focus to the element that opened it or
 * to the element that `returnFocus` names. The caller may change `placement`
 * and `side` while it is open: the same dialog stays open and keeps focus.
 */
export function Dialog({
  open,
  onClose,
  onEscape,
  title,
  closeLabel,
  placement,
  side = 'end',
  closeOnBackdropClick = true,
  children,
  actions,
  returnFocus,
}: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const surfaceRef = useRef<HTMLDivElement>(null)
  const headerRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<HTMLDivElement>(null)
  const viewContentRef = useRef<HTMLDivElement>(null)
  const actionsRef = useRef<HTMLDivElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  const unlockScrollRef = useRef<(() => void) | null>(null)
  useFocusFallback(dialogRef, titleRef, open)
  const shownTitleRef = useRef<string | null>(null)
  const closeOnBackdropClickRef = useRef(closeOnBackdropClick)
  const returnFocusRef = useRef(returnFocus)
  const onEscapeRef = useRef(onEscape)
  const titleId = useId()

  useEffect(() => {
    closeOnBackdropClickRef.current = closeOnBackdropClick
    returnFocusRef.current = returnFocus
    onEscapeRef.current = onEscape
  }, [closeOnBackdropClick, returnFocus, onEscape])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!open || !dialog) {
      return
    }
    return trackVisibleHeight(dialog)
  }, [open])

  const hasActions = Boolean(actions)
  useEffect(() => {
    const surface = surfaceRef.current
    const header = headerRef.current
    const view = viewRef.current
    const viewContent = viewContentRef.current
    if (!open || !surface || !header || !view || !viewContent) {
      return
    }
    return trackViewRoom({ surface, header, view, viewContent, actions: actionsRef.current })
  }, [open, hasActions])

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) {
      return
    }
    if (open && !dialog.open) {
      openerRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
      dialog.showModal()
      unlockScrollRef.current ??= lockDocumentScroll()
      shownTitleRef.current = title
      focusCurrentView(dialog, titleRef.current)
    } else if (!open && dialog.open) {
      dialog.close()
    } else if (open && shownTitleRef.current !== title) {
      shownTitleRef.current = title
      focusCurrentView(dialog, titleRef.current)
    }
  }, [open, title])

  useEffect(
    () => () => {
      unlockScrollRef.current?.()
      unlockScrollRef.current = null
    },
    [],
  )

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) {
      return
    }
    let pressStartedOnBackdrop = false

    const keepTabInside = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || !(event.target instanceof Element)) {
        return
      }
      if (event.target.closest('dialog') !== dialog) {
        return
      }
      const tabbable = findTabbableElements(dialog)
      const first = tabbable[0]
      const last = tabbable.at(-1)
      if (!first || !last) {
        event.preventDefault()
        return
      }
      const active = document.activeElement
      const isInside = active instanceof HTMLElement && tabbable.includes(active)
      if (!isInside && active instanceof HTMLElement && dialog.contains(active)) {
        event.preventDefault()
        ;(
          findNextTabbable(tabbable, active, event.shiftKey) ?? (event.shiftKey ? last : first)
        ).focus()
        return
      }
      if (event.shiftKey && (active === first || !isInside)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (active === last || !isInside)) {
        event.preventDefault()
        first.focus()
      }
    }
    const notePressStart = (event: PointerEvent) => {
      pressStartedOnBackdrop = event.target === dialog
    }
    const closeOnBackdropClick = (event: MouseEvent) => {
      if (event.target === dialog && pressStartedOnBackdrop && closeOnBackdropClickRef.current) {
        dialog.close()
      }
      pressStartedOnBackdrop = false
    }

    const replaceEscape = (event: Event) => {
      const escape = onEscapeRef.current
      if (escape) {
        event.preventDefault()
        escape()
      }
    }

    const keepFocusInSight = (event: FocusEvent) => {
      if (event.target instanceof Element && event.target !== dialog) {
        bringIntoSight(event.target)
      }
    }

    dialog.addEventListener('keydown', keepTabInside)
    dialog.addEventListener('pointerdown', notePressStart)
    dialog.addEventListener('click', closeOnBackdropClick)
    dialog.addEventListener('focusin', keepFocusInSight)
    dialog.addEventListener('cancel', replaceEscape)
    return () => {
      dialog.removeEventListener('cancel', replaceEscape)
      dialog.removeEventListener('keydown', keepTabInside)
      dialog.removeEventListener('pointerdown', notePressStart)
      dialog.removeEventListener('click', closeOnBackdropClick)
      dialog.removeEventListener('focusin', keepFocusInSight)
    }
  }, [])

  const handleClose = () => {
    shownTitleRef.current = null
    unlockScrollRef.current?.()
    unlockScrollRef.current = null
    const opener = openerRef.current
    openerRef.current = null
    const target = returnFocusRef.current ? returnFocusRef.current() : opener
    if (target?.isConnected) {
      target.focus()
    }
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      className={joinClassNames(styles.dialog, styles[placement], styles[side])}
      aria-labelledby={titleId}
      onClose={handleClose}
    >
      <div ref={surfaceRef} className={styles.surface}>
        <div ref={headerRef} className={styles.header}>
          <h2 id={titleId} ref={titleRef} className={styles.title} tabIndex={-1}>
            {title}
          </h2>
          <IconButton
            variant="plain"
            label={closeLabel}
            className={styles.close}
            onClick={() => dialogRef.current?.close()}
          >
            <CloseIcon />
          </IconButton>
        </div>
        <div ref={viewRef} className={styles.body}>
          <div ref={viewContentRef}>{children}</div>
        </div>
        {actions ? (
          <div ref={actionsRef} className={styles.actions}>
            {actions}
          </div>
        ) : null}
      </div>
    </dialog>
  )
}
