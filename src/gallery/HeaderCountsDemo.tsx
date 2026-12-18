import { Avatar } from '@/components/ui/Avatar'
import { formatBadgeCount } from '@/components/ui/Badge'
import { IconButton } from '@/components/ui/IconButton'

import { GalleryIcon } from './GalleryIcon'
import styles from './HeaderCountsDemo.module.scss'
import { Specimen, SpecimenGroup } from './Specimen'

type HeaderCountsCase = Readonly<{ count: number; initials: string }>

/**
 * The reference header shows AP and two counts of 2. The other rows hold the
 * widest initials and counts that the header must take.
 */
const headerCountsCases: readonly HeaderCountsCase[] = [
  { count: 0, initials: 'AP' },
  { count: 2, initials: 'AP' },
  { count: 99, initials: 'WW' },
  { count: 250, initials: 'MÄK' },
]

function describeCount(count: number): string {
  return count > 0 ? `${formatBadgeCount(count)} new` : 'none new'
}

/**
 * The header actions in a row with the gap of the header: wheel, rewards and
 * info centre with a count, and the account avatar. The finished header must
 * pass the same checks.
 */
export function HeaderCountsDemo() {
  return (
    <SpecimenGroup title="header row with counts and initials">
      {headerCountsCases.map(({ count, initials }) => (
        <Specimen key={count} state={`${formatBadgeCount(count)} and ${initials}`}>
          <div
            role="group"
            aria-label={`Header actions with ${formatBadgeCount(count)} and ${initials}`}
            className={styles.row}
          >
            <IconButton variant="quiet" label="Wheel">
              <GalleryIcon name="wheel" />
            </IconButton>
            <IconButton variant="quiet" label={`Rewards, ${describeCount(count)}`} badge={count}>
              <GalleryIcon name="gift" />
            </IconButton>
            <IconButton
              variant="quiet"
              label={`Info centre, ${describeCount(count)}`}
              badge={count}
            >
              <GalleryIcon name="bell" />
            </IconButton>
            <Avatar initials={initials} label={`Account of ${initials}`} />
          </div>
        </Specimen>
      ))}
    </SpecimenGroup>
  )
}
