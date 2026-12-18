import { NavLink } from '@/components/ui/NavLink'

import type { GalleryEntry } from '../galleryEntry'
import { longFinnishLabels } from '../utils/galleryContent'
import { Specimen, SpecimenGroup } from '../Specimen'
import styles from './NavLinkEntry.module.scss'
import { gamesPageRoute } from '@/gallery/utils/galleryRoutes'

const destinations = ['Casino', 'Live casino', 'Rewards'] as const

function NavLinkExamples() {
  return (
    <>
      <SpecimenGroup title="header">
        <Specimen state="Current page: Casino; hover the others">
          <nav aria-label="Header navigation example">
            <ul className={styles.row}>
              {destinations.map((name) => (
                <li key={name}>
                  <NavLink href={gamesPageRoute} placement="header" current={name === 'Casino'}>
                    {name}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </Specimen>
      </SpecimenGroup>
      <SpecimenGroup title="menu">
        <Specimen state="Phone menu, with a long Finnish label">
          <nav aria-label="Phone menu example" className={styles.menu}>
            <ul className={styles.column}>
              {[...destinations, longFinnishLabels.word].map((name) => (
                <li key={name}>
                  <NavLink href={gamesPageRoute} placement="menu" current={name === 'Casino'}>
                    {name}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </Specimen>
      </SpecimenGroup>
    </>
  )
}

export const navLinkGalleryEntry: GalleryEntry = {
  id: 'nav-link',
  title: 'NavLink',
  summary:
    'A link of the primary navigation. The current page has aria-current and the violet dot; every link keeps the space of the dot. The examples link to the Games page.',
  placements: [
    { variant: 'header', uses: ['Desktop header: Casino, Live casino, Rewards'] },
    { variant: 'menu', uses: ['Phone menu dialog'] },
  ],
  Examples: NavLinkExamples,
}
