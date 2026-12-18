'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/Button'
import { IconButton } from '@/components/ui/IconButton'
import { Popover, PopoverPanel, usePopover } from '@/components/ui/Popover'
import { headerAddresses } from '@/features/header/headerNavigation'

import { GalleryIcon } from './GalleryIcon'
import styles from './PopoverDemo.module.scss'
import { Specimen, SpecimenGroup } from './Specimen'

/**
 * A row of triggers with `usePopover`, and their panels after the row, as
 * the header keeps them: the visible row stays short in the HTML.
 */
function SplitRowExample() {
  const wheel = usePopover()
  const bell = usePopover()
  return (
    <>
      <div className={styles.row}>
        <IconButton {...wheel.trigger} variant="quiet" label="Wheel example">
          <GalleryIcon name="wheel" />
        </IconButton>
        <IconButton {...bell.trigger} variant="quiet" label="Notifications example">
          <GalleryIcon name="bell" />
        </IconButton>
      </div>
      <PopoverPanel {...wheel.panel} title="Daily wheel">
        <p className={styles.body}>The wheel is a preview with no prizes.</p>
      </PopoverPanel>
      <PopoverPanel {...bell.panel} title="Notifications">
        <p className={styles.body}>No new messages.</p>
      </PopoverPanel>
    </>
  )
}

/**
 * A panel with an action that closes the panel first, as the account
 * actions do before they open a dialog: one layer is open at a time.
 */
function CloseFromInsideExample() {
  const panel = usePopover()
  const [pressed, setPressed] = useState(0)
  return (
    <>
      <IconButton {...panel.trigger} variant="quiet" label="Account example">
        <GalleryIcon name="gift" />
      </IconButton>
      <PopoverPanel {...panel.panel} title="Account">
        <p className={styles.body}>The action closes this panel, then runs.</p>
        <Button
          variant="primary"
          onClick={() => {
            panel.close()
            setPressed((count) => count + 1)
          }}
        >
          Run the action
        </Button>
      </PopoverPanel>
      <p className={styles.body} role="status">
        {pressed > 0 ? `The action ran ${pressed} times.` : ''}
      </p>
    </>
  )
}

/**
 * A panel whose Retry button goes away when pressed. Focus would fall to the
 * page body; the panel moves it to its title instead.
 */
function FocusFallbackExample() {
  const [retried, setRetried] = useState(false)
  const panel = usePopover({ onOpenChange: (open) => open && setRetried(false) })
  return (
    <>
      <IconButton {...panel.trigger} variant="quiet" label="Rewards example">
        <GalleryIcon name="gift" />
      </IconButton>
      <PopoverPanel {...panel.panel} title="Rewards">
        {retried ? (
          <p className={styles.body} role="status">
            The list is loaded again (demo: nothing is fetched).
          </p>
        ) : (
          <>
            <p className={styles.body} role="alert">
              The list could not load.
            </p>
            <Button variant="secondary" onClick={() => setRetried(true)}>
              Retry
            </Button>
          </>
        )}
      </PopoverPanel>
    </>
  )
}

/**
 * Popovers with a trigger in the gallery. The trigger is drawn by a function,
 * so the examples are a client component.
 */
export function PopoverDemo() {
  return (
    <>
      <SpecimenGroup title="panel below its trigger">
        <Specimen state="Short content; Escape or a click outside closes it">
          <div className={styles.end}>
            <Popover
              title="Rewards"
              renderTrigger={(trigger) => (
                <IconButton {...trigger} variant="quiet" label="Rewards example" badge={2}>
                  <GalleryIcon name="gift" />
                </IconButton>
              )}
            >
              <p className={styles.body}>Two rewards wait for you.</p>
              <Button variant="secondary" href={headerAddresses('en').rewards}>
                Open Rewards
              </Button>
            </Popover>
          </div>
        </Specimen>
        <Specimen state="Long content: the panel scrolls inside itself on a short window">
          <div className={styles.start}>
            <Popover
              title="Info centre"
              renderTrigger={(trigger) => (
                <IconButton {...trigger} variant="quiet" label="Info centre example">
                  <GalleryIcon name="bell" />
                </IconButton>
              )}
            >
              {Array.from({ length: 8 }, (_, index) => (
                <p key={index} className={styles.body}>
                  Notification {index + 1}: new games are in the catalogue. Look for them under
                  Recommended.
                </p>
              ))}
            </Popover>
          </div>
        </Specimen>
      </SpecimenGroup>
      <SpecimenGroup title="usePopover and PopoverPanel: the panels after the row">
        <Specimen state="Two triggers in a row; their panels follow the row in the HTML">
          <SplitRowExample />
        </Specimen>
        <Specimen state="close(): an action in the panel closes the panel first; focus returns to the trigger">
          <CloseFromInsideExample />
        </Specimen>
        <Specimen state="The panel removes the focused control (Retry); focus goes to the panel title">
          <FocusFallbackExample />
        </Specimen>
      </SpecimenGroup>
      <SpecimenGroup title="before hydration and with scripts off">
        <Specimen state="The server HTML holds popover and popovertarget: the button opens the panel, Escape and a click outside close it; the panel shows in the middle of the window until script places it">
          <p className={styles.body}>
            Each example above works this way when scripts are off. An engine without the popover
            API needs script.
          </p>
        </Specimen>
      </SpecimenGroup>
    </>
  )
}
