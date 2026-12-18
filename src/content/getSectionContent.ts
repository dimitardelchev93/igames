import type { Language } from '@/i18n/languages'

import { resolveEntry, type ResolvedEntry } from './contentEntry'
import { footerEntry } from './entries/footer'

const sectionEntries = {
  footer: footerEntry,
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
  return Promise.resolve(resolveEntry(sectionEntries[section], language) as SectionContent<Section>)
}
