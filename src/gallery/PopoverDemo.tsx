'use client'

import { Button } from '@/components/ui/Button'
import { IconButton } from '@/components/ui/IconButton'
import { Popover } from '@/components/ui/Popover'
import { headerAddresses } from '@/features/header/headerNavigation'

import { GalleryIcon } from './GalleryIcon'
import styles from './PopoverDemo.module.scss'
import { Specimen, SpecimenGroup } from './Specimen'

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
    </>
  )
}
