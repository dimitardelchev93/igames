import { decorationAttribute } from '@/config/layoutAttributes'
import { getSectionContent } from '@/content/sectionContent'
import { FooterContent } from '@/features/footer/components/FooterContent'
import { FooterBackdrop } from '@/features/footer/components/FooterBackdrop'
import { FooterMarks } from '@/features/footer/components/FooterMarks'
import { LanguageChoice } from '@/features/footer/components/LanguageChoice'
import {
  fixtureFooterAddresses,
  fixtureLanguageOptions,
} from '@/features/footer/fixtures/footerFixtures'
import { englishDictionary } from '@/i18n/dictionaries/en'
import { finnishDictionary } from '@/i18n/dictionaries/fi'

import type { GalleryEntry } from '../galleryEntry'
import { Specimen, SpecimenGroup } from '../Specimen'
import styles from './FooterEntry.module.scss'

/**
 * The gallery reads the footer content through the content layer, as a page
 * does. It shows several copies of the footer, so each copy gets its own
 * region names and headings below the gallery headings.
 */
type CopyProps = Readonly<{ headingLevel: 4 | 5; regionSuffix: string }>

async function EnglishFooter({ headingLevel, regionSuffix }: CopyProps) {
  const content = await getSectionContent('footer', 'en')
  return (
    <div className={styles.surface}>
      <FooterContent
        content={content}
        text={englishDictionary.footer}
        addresses={fixtureFooterAddresses}
        headingLevel={headingLevel}
        regionSuffix={regionSuffix}
        languageChoice={
          <LanguageChoice
            heading={englishDictionary.footer.languageHeading}
            options={fixtureLanguageOptions('en')}
            headingLevel={headingLevel}
            regionSuffix={regionSuffix}
          />
        }
      />
    </div>
  )
}

async function FinnishFooter({ headingLevel, regionSuffix }: CopyProps) {
  const content = await getSectionContent('footer', 'fi')
  return (
    <div className={styles.surface} lang="fi">
      <FooterContent
        content={content}
        text={finnishDictionary.footer}
        addresses={fixtureFooterAddresses}
        headingLevel={headingLevel}
        regionSuffix={regionSuffix}
        languageChoice={
          <LanguageChoice
            heading={finnishDictionary.footer.languageHeading}
            options={fixtureLanguageOptions('fi')}
            headingLevel={headingLevel}
            regionSuffix={regionSuffix}
          />
        }
      />
    </div>
  )
}

async function FooterExamples() {
  const english = await getSectionContent('footer', 'en')
  const finnish = await getSectionContent('footer', 'fi')
  return (
    <>
      <SpecimenGroup title="footer content, on the footer surface">
        <Specimen state="English, English current" wide>
          <EnglishFooter headingLevel={5} regionSuffix="English example" />
        </Specimen>
        <Specimen state="Finnish, Suomi current (longer labels)" wide>
          <FinnishFooter headingLevel={5} regionSuffix="Finnish example" />
        </Specimen>
      </SpecimenGroup>
      <SpecimenGroup title="language choice">
        <Specimen state="English current">
          <div className={styles.surface}>
            <LanguageChoice
              heading={englishDictionary.footer.languageHeading}
              options={fixtureLanguageOptions('en')}
              headingLevel={5}
              regionSuffix="English current example"
            />
          </div>
        </Specimen>
        <Specimen state="Suomi current">
          <div className={styles.surface} lang="fi">
            <LanguageChoice
              heading={finnishDictionary.footer.languageHeading}
              options={fixtureLanguageOptions('fi')}
              headingLevel={5}
              regionSuffix="Suomi current example"
            />
          </div>
        </Specimen>
      </SpecimenGroup>
      <SpecimenGroup title="backdrop">
        <Specimen
          state="ink surface and brush, cropped by its box as the footer area crops it"
          wide
        >
          <div className={styles.backdropArea}>
            <div
              className={styles.backdropBox}
              aria-hidden="true"
              {...{ [decorationAttribute]: '' }}
            >
              <FooterBackdrop />
            </div>
          </div>
        </Specimen>
      </SpecimenGroup>
      <SpecimenGroup title="marks">
        <Specimen state="English: GCB and 18+ images, Peluuri.fi outlined text, each a link">
          <div className={styles.surface}>
            <FooterMarks
              label={englishDictionary.footer.marksLabel}
              marks={english.marks}
              links={english.markLinks}
              addresses={fixtureFooterAddresses}
            />
          </div>
        </Specimen>
        <Specimen state="Finnish: the same marks with Finnish link names">
          <div className={styles.surface} lang="fi">
            <FooterMarks
              label={finnishDictionary.footer.marksLabel}
              marks={finnish.marks}
              links={finnish.markLinks}
              addresses={fixtureFooterAddresses}
            />
          </div>
        </Specimen>
      </SpecimenGroup>
    </>
  )
}

function FooterFrameExamples({ frameWidth }: Readonly<{ frameWidth: number }>) {
  return <FinnishFooter headingLevel={4} regionSuffix={`${frameWidth} px frame`} />
}

export const footerGalleryEntry: GalleryEntry = {
  id: 'footer',
  title: 'Footer',
  summary:
    'The content of the page footer: intro, marks, the Casino and Support link groups, the language choice, the licence and copyright lines. It renders no footer element: the page frame owns the footer landmark. Each link group is a navigation region named by its heading. The language choice has two links to the same page in each language; the current one has the tick and aria-current. Each mark is a link: GCB and Peluuri.fi open another site in a new tab and their names say so, and 18+ opens the Responsible gaming page in the same tab. The columns wrap with no breakpoint, and the frames show the longer Finnish labels.',
  placements: [
    { variant: 'footer content', uses: ['Footer slot of each page'] },
    { variant: 'language choice', uses: ['Footer: language column'] },
    { variant: 'marks', uses: ['Footer: below the intro'] },
    { variant: 'backdrop', uses: ['Games page: footer backdrop slot'] },
  ],
  Examples: FooterExamples,
  FrameExamples: FooterFrameExamples,
}
