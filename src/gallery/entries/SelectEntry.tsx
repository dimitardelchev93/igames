import { Select } from '@/components/ui/Select'

import type { GalleryEntry } from '../galleryEntry'
import { Specimen, SpecimenGroup } from '../Specimen'
import styles from './FieldEntry.module.scss'

const sortOptions = ['Recommended', 'Newest', 'A to Z', 'Z to A'] as const

function SelectExamples() {
  return (
    <SpecimenGroup title="native select">
      <Specimen state="Default (open it with the keyboard)">
        <div className={styles.box}>
          <Select label="Sort" name="sort" defaultValue="Recommended">
            {sortOptions.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </Select>
        </div>
      </Specimen>
      <Specimen state="Disabled">
        <div className={styles.box}>
          <Select label="Sort, disabled" name="sort-disabled" disabled defaultValue="Newest">
            {sortOptions.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </Select>
        </div>
      </Specimen>
      <Specimen state="Long Finnish option">
        <div className={styles.box}>
          <Select label="Järjestys" name="sort-finnish" defaultValue="long">
            <option value="long">Suositeltavimmat pelivaihtoehdot ensin</option>
            <option value="new">Uusimmat</option>
          </Select>
        </div>
      </Specimen>
    </SpecimenGroup>
  )
}

export const selectGalleryEntry: GalleryEntry = {
  id: 'select',
  title: 'Select',
  summary:
    'A native select with a visible caps label and the reference box. The browser draws the open list, so each platform keeps its keyboard and touch behaviour.',
  placements: [{ variant: 'one look', uses: ['Sidebar and filters dialog: Sort'] }],
  Examples: SelectExamples,
}
