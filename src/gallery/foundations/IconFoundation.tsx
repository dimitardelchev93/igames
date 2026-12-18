import { joinClassNames } from '@/utils/classNames'

import { describeGalleryIcon, GalleryIcon, galleryIconNames } from '../GalleryIcon'
import { type FoundationHeading, FoundationSection } from './FoundationSection'
import styles from './Foundations.module.scss'

/**
 * Icons drawn dark, for the light chip style, sit on the light chip surface.
 */
const iconsOnLight = new Set<string>(['rouletteWheelOnLight', 'calendarCheck'])

/**
 * Every icon of the reference at its own size. A two-layer icon shows its
 * line drawing and its echo together, as the page shows them.
 */
export function IconFoundation({ id, title }: FoundationHeading) {
  return (
    <FoundationSection
      id={id}
      title={title}
      summary="Each icon file at its reference size. An icon is decorative: the control or the text beside it carries the name. A two-layer icon is a line drawing with a fainter echo behind it."
    >
      <ul className={styles.icons}>
        {galleryIconNames.map((name) => {
          const { box, layers } = describeGalleryIcon(name)
          return (
            <li key={name} className={styles.iconItem} data-icon={name}>
              <span
                aria-hidden="true"
                className={joinClassNames(
                  styles.iconTile,
                  iconsOnLight.has(name) && styles.onLight,
                )}
              >
                <GalleryIcon name={name} />
              </span>
              <code>{name}</code>
              <span className={styles.value}>
                {box} px, {layers === 1 ? 'one layer' : `${layers} layers`}
              </span>
            </li>
          )
        })}
      </ul>
    </FoundationSection>
  )
}
