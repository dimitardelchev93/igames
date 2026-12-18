import { Checkbox } from '@/components/ui/Checkbox'

import { demoFilterOptions, longFinnishLabels } from '../utils/galleryContent'
import type { GalleryEntry } from '../galleryEntry'
import { Specimen, SpecimenGroup } from '../Specimen'
import styles from './CheckboxEntry.module.scss'

function CheckboxExamples() {
  return (
    <SpecimenGroup title="supplier rows">
      <Specimen state="Unchecked, checked, disabled, long Finnish label">
        <fieldset className={styles.list}>
          <legend className={styles.legend}>Suppliers</legend>
          <Checkbox name="supplier" value="one">
            {demoFilterOptions[0]}
          </Checkbox>
          <Checkbox name="supplier" value="two" defaultChecked>
            {demoFilterOptions[1]}
          </Checkbox>
          <Checkbox name="supplier" value="three" disabled>
            {demoFilterOptions[2]}
          </Checkbox>
          <Checkbox name="supplier" value="long">
            {longFinnishLabels.action}
          </Checkbox>
        </fieldset>
      </Specimen>
    </SpecimenGroup>
  )
}

export const checkboxGalleryEntry: GalleryEntry = {
  id: 'checkbox',
  title: 'Checkbox',
  summary:
    'A native checkbox in a 38 px row. The label wraps the box, so the whole row is the target and Space toggles it.',
  placements: [{ variant: 'filter row', uses: ['Sidebar and filters dialog: Suppliers'] }],
  Examples: CheckboxExamples,
}
