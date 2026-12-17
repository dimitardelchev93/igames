import { TextField } from '@/components/ui/TextField'

import type { GalleryEntry } from '../galleryEntry'
import { Specimen, SpecimenGroup } from '../Specimen'
import styles from './FieldEntry.module.scss'

function TextFieldExamples() {
  return (
    <SpecimenGroup title="text and password">
      <Specimen state="Text with a hint">
        <div className={styles.wide}>
          <TextField
            label="Alias"
            name="alias"
            hint="3 to 20 letters or numbers."
            autoComplete="off"
          />
        </div>
      </Specimen>
      <Specimen state="Password with show and hide">
        <div className={styles.wide}>
          <TextField label="Password" name="password" type="password" autoComplete="off" />
        </div>
      </Specimen>
      <Specimen state="Error">
        <div className={styles.wide}>
          <TextField
            label="Alias, with an error"
            name="alias-error"
            defaultValue="a"
            error="The alias must have at least 3 characters."
            autoComplete="off"
          />
        </div>
      </Specimen>
      <Specimen state="Finnish, password">
        <div className={styles.wide}>
          <TextField
            label="Salasana"
            name="salasana"
            type="password"
            showPasswordLabel="Näytä salasana"
            hidePasswordLabel="Piilota salasana"
            autoComplete="off"
          />
        </div>
      </Specimen>
      <Specimen state="Disabled">
        <div className={styles.wide}>
          <TextField
            label="Alias, disabled"
            name="alias-disabled"
            disabled
            defaultValue="Pelaaja7"
          />
        </div>
      </Specimen>
    </SpecimenGroup>
  )
}

export const textFieldGalleryEntry: GalleryEntry = {
  id: 'text-field',
  title: 'TextField',
  summary:
    'A labelled input with the field look of the sort select. A password field has a named toggle with aria-pressed. An error marks the input invalid and links the message to it.',
  placements: [
    { variant: 'text, password', uses: ['Sign-in and registration views of the dialog'] },
  ],
  Examples: TextFieldExamples,
}
