import { Badge } from '@/components/ui/Badge'

import type { GalleryEntry } from '../galleryEntry'
import { Specimen, SpecimenGroup } from '../Specimen'

function BadgeExamples() {
  return (
    <SpecimenGroup title="count">
      <Specimen state="2">
        <Badge count={2} label="2 new rewards" />
      </Specimen>
      <Specimen state="Two digits">
        <Badge count={12} label="12 new rewards" />
      </Specimen>
      <Specimen state="Above 99">
        <Badge count={250} label="250 new rewards" />
      </Specimen>
      <Specimen state="0: no badge">
        <Badge count={0} label="No new rewards" />
      </Specimen>
    </SpecimenGroup>
  )
}

export const badgeGalleryEntry: GalleryEntry = {
  id: 'badge',
  title: 'Badge',
  summary:
    'A count in a violet pill. It shows nothing at 0 and "99+" above 99. Alone it has its own name; on an IconButton the button name says the count.',
  placements: [{ variant: 'count', uses: ['Header: Rewards and Info centre, through IconButton'] }],
  Examples: BadgeExamples,
}
