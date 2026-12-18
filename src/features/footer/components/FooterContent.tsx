import type { Route } from 'next'
import type { ReactNode } from 'react'

import { Divider } from '@/components/ui/Divider'
import type { FooterLinkKey } from '@/content/entries/footer'
import type { SectionContent } from '@/content/sectionContent'
import type { Dictionary } from '@/i18n/dictionary'

import { footerGroupHeadings, type FooterHeadingLevel } from '../utils/headings'
import styles from './FooterContent.module.scss'
import { FooterLinkGroup } from './FooterLinkGroup'
import { FooterMarks } from './FooterMarks'

export type FooterContentProps = Readonly<{
  /** The editorial content of the footer in the page language. */
  content: SectionContent<'footer'>
  /** The footer group of the dictionary of the page language: headings and labels. */
  text: Dictionary['footer']
  /** The address of each footer link, already in the page language. */
  addresses: Readonly<Record<FooterLinkKey, Route>>
  /** The language column, for example a LanguageChoice. */
  languageChoice: ReactNode
  headingLevel?: FooterHeadingLevel
  /** Words that tell this copy apart where one page shows several. */
  regionSuffix?: string
}>

/**
 * The content of the page footer: the intro and marks, the Casino and Support
 * link groups, the language column, then the licence and copyright lines.
 * The editorial text comes from the footer content and the headings and
 * labels from the dictionary; this part reads no data itself. It
 * renders no footer element: the page frame owns the one footer landmark and
 * places this content in it.
 */
export function FooterContent({
  content,
  text,
  addresses,
  languageChoice,
  headingLevel = 2,
  regionSuffix,
}: FooterContentProps) {
  return (
    <div className={styles.content}>
      <div className={styles.columns}>
        <div className={styles.brand}>
          <p className={styles.intro}>{content.intro}</p>
          <FooterMarks
            label={text.marksLabel}
            marks={content.marks}
            links={content.markLinks}
            addresses={addresses}
          />
        </div>
        {content.linkGroups.map((group) => (
          <FooterLinkGroup
            key={group.group}
            heading={text[footerGroupHeadings[group.group]]}
            headingLevel={headingLevel}
            regionSuffix={regionSuffix}
            links={group.links.map((linkKey) => ({
              label: text[linkKey],
              href: addresses[linkKey],
            }))}
          />
        ))}
        {languageChoice}
      </div>
      <div className={styles.legal}>
        <Divider />
        <p className={styles.licence}>{content.legal}</p>
        <Divider tone="subtle" className={styles.copyrightLine} />
        <p className={styles.copyright}>
          © {content.copyrightYear} {content.copyrightHolder} · {content.rightsReserved}
        </p>
      </div>
    </div>
  )
}
