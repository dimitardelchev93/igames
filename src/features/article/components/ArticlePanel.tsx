import { getSectionContent } from '@/content/sectionContent'
import { getDictionary } from '@/i18n/dictionaryLoader'
import type { Language } from '@/i18n/languages'

import { ArticleContent } from './ArticleContent'

/**
 * The article panel of a page in one language. It reads the positions from
 * the content layer and the labels from the dictionary. Pass it to the
 * `article` slot of the Games page shell.
 */
export async function ArticlePanel({
  language,
  headingId,
}: Readonly<{ language: Language; headingId?: string }>) {
  const content = await getSectionContent('article', language)
  const text = getDictionary(language).article

  return (
    <ArticleContent
      heading={text.heading}
      listLabel={text.listLabel}
      positions={content.positions}
      readMore={text.readMore}
      readLess={text.readLess}
      slides={{ label: text.slidesLabel, slideLabel: text.slideLabel }}
      headingId={headingId}
    />
  )
}
