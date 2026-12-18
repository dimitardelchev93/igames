import type { Language } from '@/i18n/languages'

import { resolveEntry, type ContentEntry, type ResolvedEntry } from './contentEntry'
import { articleEntry } from './entries/article'
import { footerEntry } from './entries/footer'
import { promotionsEntry } from './entries/promotions'
import { providersEntry } from './entries/providers'

const sectionEntries = {
  article: articleEntry,
  footer: footerEntry,
  promotions: promotionsEntry,
  providers: providersEntry,
} as const

export type SectionName = keyof typeof sectionEntries

export type SectionContent<Section extends SectionName> = ResolvedEntry<
  (typeof sectionEntries)[Section]
>

/**
 * The data access layer of the editorial content. Call it on the server only,
 * from a Server Component, and pass a client component only the fields that
 * it needs. Today it reads the mock entries of `entries/`. A real CMS client
 * replaces this body: it fetches the entry, checks the response at this
 * boundary and returns the same shape, so no component changes.
 */
export function getSectionContent<Section extends SectionName>(
  section: Section,
  language: Language,
): Promise<SectionContent<Section>> {
  const entry: ContentEntry<unknown, unknown> = sectionEntries[section]
  return Promise.resolve(resolveEntry(entry, language) as SectionContent<Section>)
}
