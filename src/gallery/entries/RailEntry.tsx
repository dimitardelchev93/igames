import { Rail, RailItem } from '@/components/ui/Rail'

import type { GalleryEntry } from '../galleryEntry'
import { Specimen, SpecimenGroup } from '../Specimen'
import styles from './RailEntry.module.scss'

const sampleItems = Array.from({ length: 12 }, (_, index) => `Item ${index + 1}`)

function SampleRail({
  name,
  fade,
  withControls,
}: Readonly<{ name: string; fade: 'none' | 'end' | 'both'; withControls: boolean }>) {
  return (
    <Rail
      label={name}
      fade={fade}
      className={styles.rail}
      controls={withControls ? { previous: `Previous ${name}`, next: `Next ${name}` } : undefined}
    >
      {sampleItems.map((item) => (
        <RailItem key={item} className={styles.item}>
          <a className={styles.link} href={`#${item.replace(' ', '-').toLowerCase()}`}>
            {item}
          </a>
        </RailItem>
      ))}
    </Rail>
  )
}

function RailExamples() {
  return (
    <SpecimenGroup title="fades and controls">
      <Specimen state="end fade, controls for a fine pointer" wide>
        <SampleRail name="sample rail with controls" fade="end" withControls />
      </Specimen>
      <Specimen state="fade at both ends, no controls" wide>
        <SampleRail name="sample rail with two fades" fade="both" withControls={false} />
      </Specimen>
      <Specimen state="no fade, no controls" wide>
        <SampleRail name="sample rail with no fade" fade="none" withControls={false} />
      </Specimen>
    </SpecimenGroup>
  )
}

function RailFrameExamples({ frameWidth }: Readonly<{ frameWidth: number }>) {
  return <SampleRail name={`sample rail, ${frameWidth} px frame`} fade="end" withControls />
}

export const railGalleryEntry: GalleryEntry = {
  id: 'rail',
  title: 'Rail',
  summary:
    'One row of items that scrolls sideways inside itself, so the page never does. It is a named list; touch, wheel, trackpad and keyboard focus move it, and a focused item scrolls clear of the fade. The fade is a decoration. A fine pointer also gets previous and next controls, which show only when the rail can move that way; they are out of the tab order and hidden from assistive technology, since each item is reachable directly. The caller sets the gap, the padding and the fade through custom properties.',
  placements: [{ variant: 'end fade with controls', uses: ['Providers panel'] }],
  Examples: RailExamples,
  FrameExamples: RailFrameExamples,
}
