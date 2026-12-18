import { Divider } from '@/components/ui/Divider'
import { joinClassNames } from '@/utils/classNames'

import { GalleryIcon } from '../GalleryIcon'
import type { GalleryEntry } from '../galleryEntry'
import { Specimen, SpecimenGroup } from '../Specimen'
import styles from './FooterFoundationsEntry.module.scss'

const footerLinks = ['Rewards', 'Games', 'Banking', 'Profile'] as const

function FooterFoundationsExamples() {
  return (
    <>
      <SpecimenGroup title="footer text on the footer surface">
        <Specimen state="footer-heading, footer-link, footer-intro" wide>
          <div className={styles.footer}>
            <p className={styles.intro}>
              Every possibility starts with a first move. Play clearly and responsibly.
            </p>
            <div>
              <p className={styles.heading}>Casino</p>
              <ul className={styles.links}>
                {footerLinks.map((link) => (
                  <li key={link}>{link}</li>
                ))}
              </ul>
            </div>
          </div>
        </Specimen>
        <Specimen state="footer-option, footer-mark, the dividers, fine-print" wide>
          <div className={styles.footer}>
            <div className={styles.column}>
              <p className={styles.heading}>
                <GalleryIcon name="globe" />
                Language
              </p>
              <p className={styles.option}>
                <GalleryIcon name="flagFi" />
                Suomi
              </p>
              <p className={joinClassNames(styles.option, styles.current)}>
                <GalleryIcon name="flagGb" />
                English
                <span className={styles.tick}>
                  <GalleryIcon name="check" />
                </span>
              </p>
              <p className={styles.mark}>Demo mark</p>
            </div>
            <div className={styles.legal}>
              <Divider />
              <p className={styles.licence}>
                Demo licence text in white at 38%, as drawn: 3.53:1 on the footer surface.
              </p>
              <Divider tone="subtle" className={styles.copyrightLine} />
              <p className={styles.copyright}>© Demo · All rights reserved</p>
            </div>
          </div>
        </Specimen>
      </SpecimenGroup>
      <SpecimenGroup title="providers panel heading">
        <Specimen state="providers-eyebrow and providers-title on the panel surface" wide>
          <div className={styles.providers}>
            <GalleryIcon name="star" />
            <div>
              <p className={styles.eyebrow}>Demo / the game makers</p>
              <p className={styles.title}>Providers</p>
            </div>
          </div>
        </Specimen>
      </SpecimenGroup>
    </>
  )
}

export const footerFoundationsGalleryEntry: GalleryEntry = {
  id: 'footer-foundations',
  title: 'Footer and providers foundations',
  summary:
    'Tokens, type styles and icons for the footer and the providers panel. They are not components: the footer and providers tasks build their composites on them. The licence text (3.53:1) and the providers eyebrow (3.09:1) stay as drawn, by the owner decision that text contrast follows the reference; the accessibility check lists both.',
  placements: [
    {
      variant: 'footer tokens and type styles',
      uses: ['Footer link groups, intro, language rows, outlined mark, licence and copyright'],
    },
    { variant: 'providers tokens and type styles', uses: ['Providers panel heading'] },
    { variant: 'globe, check, two flags', uses: ['Footer language choice'] },
  ],
  Examples: FooterFoundationsExamples,
}
