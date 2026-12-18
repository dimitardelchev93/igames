import { getCatalogue } from '@/content/catalogueLoader'
import { getSectionContent } from '@/content/sectionContent'
import { getDictionary } from '@/i18n/dictionaryLoader'
import type { Language } from '@/i18n/languages'

import { providerLinkTarget } from '../utils/providerLinks'
import { ProvidersContent } from './ProvidersContent'

/**
 * The providers panel of a page in one language. It reads the panel text and
 * the providers from the content layer and the link labels from the
 * dictionary. Pass it to the `providers` slot of the Games page shell.
 */
export async function ProvidersPanel({
  language,
  headingId,
}: Readonly<{
  language: Language
  /** The id of the h2. Leave it out on a page; a gallery with several panels gives each its own. */
  headingId?: string
}>) {
  const [content, catalogue] = await Promise.all([
    getSectionContent('providers', language),
    getCatalogue(language),
  ])
  const text = getDictionary(language).providers

  return (
    <ProvidersContent
      eyebrow={content.eyebrow}
      heading={content.heading}
      providers={content.providers.map((provider) => ({
        provider,
        target: providerLinkTarget(provider, catalogue, language, text),
      }))}
      controls={{ previous: text.previous, next: text.next }}
      headingId={headingId}
    />
  )
}
