import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'

import { Dialog, dialogFocusAttribute, type DialogProps } from '../Dialog'
import { scrollLockAttribute } from '../scrollLock'

afterAll(() => {
  jest.restoreAllMocks()
})

/**
 * jsdom has no top layer and no layout, so these stubs only open and close
 * the element, give each element one box and let it scroll into view with
 * no effect. The browser tests cover the modal behaviour and the scrolling.
 */
beforeAll(() => {
  Element.prototype.scrollIntoView = jest.fn()
  jest
    .spyOn(HTMLElement.prototype, 'getClientRects')
    .mockReturnValue([new DOMRect(0, 0, 10, 10)] as unknown as DOMRectList)
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (this.hasAttribute('open')) {
      this.removeAttribute('open')
      this.dispatchEvent(new Event('close'))
    }
  }
})

type ViewName = 'details' | 'sign-in'

function DialogHarness({
  closeOnBackdropClick,
  escapeGoesBack = false,
}: Pick<DialogProps, 'closeOnBackdropClick'> & { escapeGoesBack?: boolean } = {}) {
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<ViewName>('details')
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open details
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={view === 'details' ? 'Game details' : 'Sign in to save'}
        closeLabel="Close"
        placement="center"
        closeOnBackdropClick={closeOnBackdropClick}
        onEscape={escapeGoesBack && view === 'sign-in' ? () => setView('details') : undefined}
      >
        {view === 'details' ? (
          <button
            type="button"
            onClick={() => setView('sign-in')}
            {...{ [dialogFocusAttribute]: '' }}
          >
            Save to favourites
          </button>
        ) : (
          <>
            <p>Sign in first.</p>
            <button type="button" onClick={() => setView('details')}>
              Back to details
            </button>
          </>
        )}
      </Dialog>
    </>
  )
}

function ReturnFocusHarness({ target }: { target: 'sidebar' | 'none' }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open filters
      </button>
      <button type="button" id="sidebar-control">
        Sidebar control
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Filters"
        closeLabel="Close"
        placement="screen-then-drawer"
        returnFocus={() =>
          target === 'sidebar' ? document.getElementById('sidebar-control') : null
        }
        actions={<button type="button">Show results</button>}
      >
        <p>Form</p>
      </Dialog>
    </>
  )
}

describe('Dialog', () => {
  it('sends focus to the element that returnFocus names', async () => {
    const user = userEvent.setup()
    render(<ReturnFocusHarness target="sidebar" />)
    await user.click(screen.getByRole('button', { name: 'Open filters' }))

    await user.click(screen.getByRole('button', { name: 'Close' }))

    expect(screen.getByRole('button', { name: 'Sidebar control' })).toHaveFocus()
  })

  it('leaves focus alone when returnFocus gives null, and shows the actions', async () => {
    const user = userEvent.setup()
    render(<ReturnFocusHarness target="none" />)
    await user.click(screen.getByRole('button', { name: 'Open filters' }))
    expect(screen.getByRole('button', { name: 'Show results' })).toBeVisible()
    const close = screen.getByRole('button', { name: 'Close' })

    await user.click(close)

    expect(screen.getByRole('button', { name: 'Open filters' })).not.toHaveFocus()
    expect(screen.getByRole('button', { name: 'Sidebar control' })).not.toHaveFocus()
  })

  it('opens with its title as its name, focuses the marked control and locks the page', async () => {
    const user = userEvent.setup()
    render(<DialogHarness />)

    await user.click(screen.getByRole('button', { name: 'Open details' }))

    expect(screen.getByRole('dialog', { name: 'Game details' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Save to favourites' })).toHaveFocus()
    expect(document.documentElement).toHaveAttribute(scrollLockAttribute)
  })

  it('follows a view change with its name and moves focus to the title when nothing is marked', async () => {
    const user = userEvent.setup()
    render(<DialogHarness />)
    await user.click(screen.getByRole('button', { name: 'Open details' }))

    await user.click(screen.getByRole('button', { name: 'Save to favourites' }))
    expect(screen.getByRole('dialog', { name: 'Sign in to save' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Sign in to save' })).toHaveFocus()

    await user.click(screen.getByRole('button', { name: 'Back to details' }))
    expect(screen.getByRole('dialog', { name: 'Game details' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Save to favourites' })).toHaveFocus()
  })

  it('closes with the close button, unlocks the page and returns focus to the opener', async () => {
    const user = userEvent.setup()
    render(<DialogHarness />)
    const opener = screen.getByRole('button', { name: 'Open details' })
    await user.click(opener)

    await user.click(screen.getByRole('button', { name: 'Close' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(opener).toHaveFocus()
    expect(document.documentElement).not.toHaveAttribute(scrollLockAttribute)
  })

  it('closes on a click on the backdrop unless the caller stops it', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<DialogHarness />)
    await user.click(screen.getByRole('button', { name: 'Open details' }))
    const dialog = screen.getByRole('dialog')
    fireEvent.pointerDown(dialog)
    fireEvent.click(dialog)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    unmount()

    render(<DialogHarness closeOnBackdropClick={false} />)
    await user.click(screen.getByRole('button', { name: 'Open details' }))
    const keptDialog = screen.getByRole('dialog')
    fireEvent.pointerDown(keptDialog)
    fireEvent.click(keptDialog)
    expect(screen.getByRole('dialog')).toBeVisible()
  })

  it('lets Escape close by default, and calls onEscape in place of a close when it is set', async () => {
    const user = userEvent.setup()
    const pressEscape = () => {
      const escape = new Event('cancel', { cancelable: true })
      act(() => {
        screen.getByRole('dialog', { hidden: true }).dispatchEvent(escape)
      })
      return escape.defaultPrevented
    }
    const { unmount } = render(<DialogHarness />)
    await user.click(screen.getByRole('button', { name: 'Open details' }))
    await user.click(screen.getByRole('button', { name: 'Save to favourites' }))
    expect(pressEscape()).toBe(false)
    unmount()

    render(<DialogHarness escapeGoesBack />)
    await user.click(screen.getByRole('button', { name: 'Open details' }))
    await user.click(screen.getByRole('button', { name: 'Save to favourites' }))
    expect(screen.getByRole('dialog', { name: 'Sign in to save' })).toBeInTheDocument()

    expect(pressEscape()).toBe(true)
    expect(screen.getByRole('dialog', { name: 'Game details' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save to favourites' })).toHaveFocus()
    expect(pressEscape()).toBe(false)
  })

  it('wraps Tab from the last control to the first and Shift+Tab back', async () => {
    const user = userEvent.setup()
    render(<DialogHarness />)
    await user.click(screen.getByRole('button', { name: 'Open details' }))
    const close = screen.getByRole('button', { name: 'Close' })
    const save = screen.getByRole('button', { name: 'Save to favourites' })

    fireEvent.keyDown(save, { key: 'Tab' })
    expect(close).toHaveFocus()
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })
    expect(save).toHaveFocus()
  })

  it('moves Tab on from an element that is not in its list, such as a scrolling view that Firefox lets Tab reach', () => {
    render(
      <Dialog open onClose={() => undefined} title="Sign in" closeLabel="Close" placement="center">
        <p tabIndex={-1}>A long view</p>
        <button type="button">Log in</button>
      </Dialog>,
    )
    const close = screen.getByRole('button', { name: 'Close' })
    const logIn = screen.getByRole('button', { name: 'Log in' })
    const view = screen.getByText('A long view')

    view.focus()
    fireEvent.keyDown(view, { key: 'Tab' })
    expect(logIn).toHaveFocus()

    view.focus()
    fireEvent.keyDown(view, { key: 'Tab', shiftKey: true })
    expect(close).toHaveFocus()
  })
})
