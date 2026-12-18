import { Rail, RailItem, type RailControlsReveal, type RailFade } from '@/components/ui/Rail'

import type { GalleryEntry } from '../galleryEntry'
import { Specimen, SpecimenGroup } from '../Specimen'
import styles from './RailEntry.module.scss'

const sampleItems = Array.from({ length: 12 }, (_, index) => `Item ${index + 1}`)

type SampleRailProps = Readonly<{
  name: string
  fade: RailFade
  withControls: boolean
  controlsReveal?: RailControlsReveal
  mouseDrag?: boolean
  withDots?: boolean
  snap?: 'start'
  itemCount?: number
  keepCurrentClear?: boolean
  /** The index of the item that holds `aria-current`. */
  currentItem?: number
}>

function SampleRail({
  name,
  fade,
  withControls,
  controlsReveal,
  mouseDrag,
  withDots = false,
  snap,
  itemCount = sampleItems.length,
  keepCurrentClear,
  currentItem,
}: SampleRailProps) {
  return (
    <Rail
      label={name}
      fade={fade}
      className={styles.rail}
      controls={withControls ? { previous: `Previous ${name}`, next: `Next ${name}` } : undefined}
      controlsReveal={controlsReveal}
      mouseDrag={mouseDrag}
      snap={snap}
      keepCurrentClear={keepCurrentClear}
      pagination={
        withDots
          ? {
              label: `${name} slides`,
              slideLabels: sampleItems.map(
                (_, index) => `Slide ${index + 1} of ${sampleItems.length}`,
              ),
              tone: 'subtle',
            }
          : undefined
      }
    >
      {sampleItems.slice(0, itemCount).map((item, index) => (
        <RailItem key={item} className={styles.item}>
          <a
            className={styles.link}
            href={`#${item.replace(' ', '-').toLowerCase()}`}
            aria-current={index === currentItem ? 'page' : undefined}
          >
            {item}
          </a>
        </RailItem>
      ))}
    </Rail>
  )
}

function RailExamples() {
  return (
    <SpecimenGroup title="fades, controls, dots and drag">
      <Specimen state="end fade, controls for a fine pointer" wide>
        <SampleRail name="sample rail with controls" fade="end" withControls />
      </Specimen>
      <Specimen state="controls only while a mouse is over the rail, mouse drag" wide>
        <SampleRail
          name="sample rail with hover controls"
          fade="end"
          withControls
          controlsReveal="hover"
          mouseDrag
        />
      </Specimen>
      <Specimen state="dots: the current slide follows the scroll, a dot goes to its slide" wide>
        <SampleRail name="sample rail with dots" fade="end" withControls withDots />
      </Specimen>
      <Specimen state="dots, each item snaps to the start" wide>
        <SampleRail
          name="sample rail with dots and snapping"
          fade="none"
          withControls={false}
          withDots
          snap="start"
          mouseDrag
        />
      </Specimen>
      <Specimen state="fade at both ends, no controls" wide>
        <SampleRail name="sample rail with two fades" fade="both" withControls={false} />
      </Specimen>
      <Specimen state="fades only where an item is beyond the edge, mouse drag" wide>
        <SampleRail
          name="sample rail with overflow fades"
          fade="overflow"
          withControls={false}
          mouseDrag
        />
      </Specimen>
      <Specimen state="overflow fades, all items fit: no fade" wide>
        <SampleRail
          name="sample rail with overflow fades, all fit"
          fade="overflow"
          withControls={false}
          itemCount={3}
        />
      </Specimen>
      <Specimen state="no fade, no controls" wide>
        <SampleRail name="sample rail with no fade" fade="none" withControls={false} />
      </Specimen>
      <Specimen state="the current item, far along the row, is kept in view" wide>
        <SampleRail
          name="sample rail with a current item"
          fade="none"
          withControls={false}
          keepCurrentClear
          currentItem={10}
        />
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
    'One row of items that scrolls sideways inside itself, so the page never does. It is a named list; touch, wheel, trackpad and keyboard focus move it, and a focused item scrolls clear of the fade. The fade is a decoration. A fine pointer also gets previous and next controls, which show only when the rail can move that way; they are out of the tab order and hidden from assistive technology, since each item is reachable directly. Optionally the controls show only while a mouse is over the rail, a mouse can drag the row, the items snap to the start, and dots after the row mark the current slide and go to a slide. With overflow fades, each fade shows only while an item is beyond its end. The caller sets the gap, the padding and the fade through custom properties.',
  placements: [
    {
      variant: 'overflow fades, mouse drag',
      uses: ['Providers panel'],
    },
    { variant: 'end fade with controls, current item kept clear', uses: ['Category strip'] },
  ],
  Examples: RailExamples,
  FrameExamples: RailFrameExamples,
}
