'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/Button'
import { Dialog, type DialogPlacement, type DialogSide } from '@/components/ui/Dialog'

import styles from './DialogDemos.module.scss'

const layouts = [
  { id: 'center', label: 'Centre', placement: 'center', side: 'end' },
  { id: 'drawer-end', label: 'Drawer at the end', placement: 'drawer', side: 'end' },
  { id: 'drawer-start', label: 'Drawer at the start', placement: 'drawer', side: 'start' },
] as const satisfies ReadonlyArray<{
  id: string
  label: string
  placement: DialogPlacement
  side: DialogSide
}>

type LayoutId = (typeof layouts)[number]['id']

/**
 * A dialog whose caller changes `placement` and `side` while it is open. The
 * dialog stays open and the focus stays on the chosen radio button.
 */
export function PlacementSwitchDemo() {
  const [open, setOpen] = useState(false)
  const [layoutId, setLayoutId] = useState<LayoutId>('center')
  const layout = layouts.find(({ id }) => id === layoutId) ?? layouts[0]
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open the placement switch
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Placement switch"
        closeLabel="Close"
        placement={layout.placement}
        side={layout.side}
      >
        <fieldset className={styles.options}>
          <legend>Placement</legend>
          {layouts.map(({ id, label }) => (
            <label key={id} className={styles.choice}>
              <input
                type="radio"
                name="dialog-placement"
                value={id}
                checked={layoutId === id}
                onChange={() => setLayoutId(id)}
              />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
      </Dialog>
    </>
  )
}
