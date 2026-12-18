import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToStaticMarkup } from 'react-dom/server'

import {
  Popover,
  PopoverPanel,
  popoverFallbackOpenAttribute,
  popoverPlacedAttribute,
  usePopover,
  type PopoverProps,
} from '../Popover'

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

/**
 * jsdom has no layout: each element reports no client rects. The component
 * treats such a trigger as hidden, so the tests give each element one rect.
 */
function giveEachElementABox() {
  return jest
    .spyOn(HTMLElement.prototype, 'getClientRects')
    .mockReturnValue([new DOMRect(0, 0, 40, 40)] as unknown as DOMRectList)
}

/**
 * A minimal popover API: showPopover and hidePopover fire the events of the
 * platform, and `:popover-open` matches the open panel.
 */
function installNativePopover() {
  const openPanels = new WeakSet<Element>()
  const nativeMatches = Object.getOwnPropertyDescriptor(Element.prototype, 'matches')?.value as (
    this: Element,
    selector: string,
  ) => boolean
  function fireToggle(panel: HTMLElement, type: string, newState: 'open' | 'closed') {
    const event = new Event(type)
    Object.assign(event, { newState })
    panel.dispatchEvent(event)
  }
  Object.assign(HTMLElement.prototype, {
    showPopover(this: HTMLElement) {
      fireToggle(this, 'beforetoggle', 'open')
      openPanels.add(this)
      fireToggle(this, 'toggle', 'open')
    },
    hidePopover(this: HTMLElement) {
      openPanels.delete(this)
      fireToggle(this, 'toggle', 'closed')
    },
  })
  const matches = jest
    .spyOn(Element.prototype, 'matches')
    .mockImplementation(function matchesWithPopover(this: Element, selector: string) {
      return selector === ':popover-open'
        ? openPanels.has(this)
        : nativeMatches.call(this, selector)
    })
  return () => {
    matches.mockRestore()
    const prototype = HTMLElement.prototype as unknown as Partial<Record<string, unknown>>
    delete prototype.showPopover
    delete prototype.hidePopover
  }
}

function RewardsPopover(props: Partial<PopoverProps>) {
  return (
    <>
      <button type="button">Before</button>
      <Popover
        title="Rewards"
        renderTrigger={(trigger) => (
          <button type="button" {...trigger}>
            Open rewards
          </button>
        )}
        {...props}
      >
        <button type="button">All rewards</button>
      </Popover>
    </>
  )
}

/** A panel whose action closes the panel first, as an account action does. */
function PanelWithClosingAction({ onAction }: Readonly<{ onAction: () => void }>) {
  const account = usePopover()
  return (
    <>
      <button type="button" {...account.trigger}>
        Open account
      </button>
      <PopoverPanel {...account.panel} title="Account">
        <button
          type="button"
          onClick={() => {
            account.close()
            onAction()
          }}
        >
          Run the action
        </button>
      </PopoverPanel>
    </>
  )
}

beforeAll(() => {
  globalThis.ResizeObserver = ResizeObserverStub
})

describe('Popover without the popover API', () => {
  beforeEach(() => {
    giveEachElementABox()
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('closes from an action inside the panel through close()', async () => {
    const user = userEvent.setup()
    const onAction = jest.fn()
    render(<PanelWithClosingAction onAction={onAction} />)
    await user.click(screen.getByRole('button', { name: 'Open account' }))

    await user.click(screen.getByRole('button', { name: 'Run the action' }))

    expect(onAction).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('dialog', { name: 'Account', hidden: true })).not.toHaveAttribute(
      popoverFallbackOpenAttribute,
    )
    expect(screen.getByRole('button', { name: 'Open account' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  it('is a closed, named dialog that the trigger controls, with no popover attributes', () => {
    render(<RewardsPopover />)

    const trigger = screen.getByRole('button', { name: 'Open rewards' })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    const panel = screen.getByRole('dialog', { name: 'Rewards', hidden: true })
    expect(trigger).toHaveAttribute('aria-controls', panel.id)
    expect(trigger).not.toHaveAttribute('popovertarget')
    expect(panel).not.toHaveAttribute('popover')
    expect(panel).not.toHaveAttribute(popoverFallbackOpenAttribute)
  })

  it('opens below the trigger and reports the change', async () => {
    const user = userEvent.setup()
    const onOpenChange = jest.fn()
    render(<RewardsPopover onOpenChange={onOpenChange} />)

    await user.click(screen.getByRole('button', { name: 'Open rewards' }))

    const panel = screen.getByRole('dialog', { name: 'Rewards' })
    expect(panel).toHaveAttribute(popoverFallbackOpenAttribute)
    expect(panel).toHaveAttribute(popoverPlacedAttribute)
    expect(screen.getByRole('button', { name: 'Open rewards' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    expect(onOpenChange).toHaveBeenLastCalledWith(true)
  })

  it('closes with Escape and returns focus to the trigger', async () => {
    const user = userEvent.setup()
    render(<RewardsPopover />)
    await user.click(screen.getByRole('button', { name: 'Open rewards' }))
    screen.getByRole('button', { name: 'All rewards' }).focus()

    await user.keyboard('{Escape}')

    const trigger = screen.getByRole('button', { name: 'Open rewards' })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).toHaveFocus()
  })

  it('closes on a press outside and leaves focus where the press put it', async () => {
    const user = userEvent.setup()
    render(<RewardsPopover />)
    await user.click(screen.getByRole('button', { name: 'Open rewards' }))

    await user.click(screen.getByRole('button', { name: 'Before' }))

    expect(screen.getByRole('button', { name: 'Open rewards' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
    expect(screen.getByRole('button', { name: 'Before' })).toHaveFocus()
  })

  it('stays open on a press inside the panel and closes with a second trigger press', async () => {
    const user = userEvent.setup()
    render(<RewardsPopover />)
    const trigger = screen.getByRole('button', { name: 'Open rewards' })
    await user.click(trigger)

    fireEvent.pointerDown(screen.getByRole('button', { name: 'All rewards' }))
    expect(trigger).toHaveAttribute('aria-expanded', 'true')

    await user.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it('closes when its trigger leaves the layout and gives focus to the fallback', async () => {
    const user = userEvent.setup()
    const fallback = document.createElement('button')
    document.body.append(fallback)
    render(<RewardsPopover returnFocus={() => fallback} />)
    const trigger = screen.getByRole('button', { name: 'Open rewards' })
    await user.click(trigger)
    screen.getByRole('button', { name: 'All rewards' }).focus()

    jest.spyOn(trigger, 'getClientRects').mockReturnValue([] as unknown as DOMRectList)
    await act(async () => {
      window.dispatchEvent(new Event('resize'))
      await new Promise((resolve) => requestAnimationFrame(resolve))
    })

    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(fallback).toHaveFocus()
    fallback.remove()
  })
})

describe('Popover with the popover API', () => {
  let removeNativePopover: () => void

  beforeEach(() => {
    giveEachElementABox()
    removeNativePopover = installNativePopover()
  })

  afterEach(() => {
    removeNativePopover()
    jest.restoreAllMocks()
  })

  it('hides the panel through the platform when close() runs', () => {
    render(<PanelWithClosingAction onAction={() => undefined} />)
    const panel = screen.getByRole('dialog', { name: 'Account', hidden: true })
    act(() => panel.showPopover())

    fireEvent.click(screen.getByRole('button', { name: 'Run the action' }))

    expect(panel.matches(':popover-open')).toBe(false)
    expect(screen.getByRole('button', { name: 'Open account' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  it('renders server HTML that opens the panel without script', () => {
    const view = renderToStaticMarkup(<RewardsPopover />)

    expect(view).toMatch(/<button type="button" popovertarget="[^"]+" aria-expanded="false"/i)
    expect(view).toMatch(/popover="auto" role="dialog" aria-labelledby=/)
  })

  it('follows the toggle events: expanded state, place and focus return', () => {
    const onOpenChange = jest.fn()
    render(<RewardsPopover onOpenChange={onOpenChange} />)
    const trigger = screen.getByRole('button', { name: 'Open rewards' })
    const panel = screen.getByRole('dialog', { name: 'Rewards', hidden: true })

    act(() => panel.showPopover())
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(panel).toHaveAttribute(popoverPlacedAttribute)
    expect(panel).not.toHaveAttribute(popoverFallbackOpenAttribute)
    expect(onOpenChange).toHaveBeenLastCalledWith(true)

    screen.getByRole('button', { name: 'All rewards' }).focus()
    act(() => panel.hidePopover())
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(panel).not.toHaveAttribute(popoverPlacedAttribute)
    expect(trigger).toHaveFocus()
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
  })

  it('leaves the panel to the platform on a trigger click', async () => {
    const user = userEvent.setup()
    render(<RewardsPopover />)

    await user.click(screen.getByRole('button', { name: 'Open rewards' }))

    expect(screen.getByRole('button', { name: 'Open rewards' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })
})
