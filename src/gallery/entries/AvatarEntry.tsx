import { Avatar } from '@/components/ui/Avatar'

import type { GalleryEntry } from '../galleryEntry'
import { Specimen, SpecimenGroup } from '../Specimen'

function AvatarExamples() {
  return (
    <SpecimenGroup title="avatar">
      <Specimen state="Initials">
        <Avatar initials="AP" label="Account of AP" />
      </Specimen>
      <Specimen state="Placeholder">
        <Avatar label="Account" />
      </Specimen>
      <Specimen state="Wide letters">
        <Avatar initials="WW" label="Account of WW" />
      </Specimen>
      <Specimen state="Three letters">
        <Avatar initials="MÄK" label="Account of MÄK" />
      </Specimen>
    </SpecimenGroup>
  )
}

export const avatarGalleryEntry: GalleryEntry = {
  id: 'avatar',
  title: 'Avatar',
  summary:
    'The 40 px account circle: initials, or a placeholder figure of the same size. Inside the account button it is decorative; alone it has its own name.',
  placements: [{ variant: 'initials and placeholder', uses: ['Header: My account', 'Account UI'] }],
  Examples: AvatarExamples,
}
