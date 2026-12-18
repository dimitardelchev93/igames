import type { Route } from 'next'
import Link from 'next/link'
import { useId, type MouseEvent, type Ref } from 'react'

import check from '@/assets/icons/check.svg'
import flagFi from '@/assets/icons/flag-fi.svg'
import flagGb from '@/assets/icons/flag-gb.svg'
import globe from '@/assets/icons/globe.svg'
import type { Language } from '@/i18n/languages'

import { regionNameProps, type FooterHeadingLevel } from '../headingLevel'
import { FooterHeading } from './FooterHeading'
import styles from './LanguageChoice.module.scss'

const flags = { en: flagGb, fi: flagFi } as const

export type LanguageOption = Readonly<{
  language: Language
  /** The name of the language in that language, for example "Suomi". */
  name: string
  /** The same page in this language, with the query string and the hash. */
  href: Route
  current: boolean
}>

export type LanguageChoiceProps = Readonly<{
  heading: string
  options: readonly LanguageOption[]
  /**
   * Called at the click on a language, before the navigation. It can call
   * `preventDefault` on the event to navigate in its own way.
   */
  onChoose?: (language: Language, event: MouseEvent<HTMLAnchorElement>) => void
  /** The navigation region, for example to move focus into it. */
  ref?: Ref<HTMLElement>
  headingLevel?: FooterHeadingLevel
  /** Words that tell this copy apart where one page shows several. */
  regionSuffix?: string
}>

/**
 * The language column of the footer: two links to the same page in each
 * language. Without JavaScript each one is a normal link. The flags are
 * decorative; the current language has the tick and aria-current.
 */
export function LanguageChoice({
  heading,
  options,
  onChoose,
  ref,
  headingLevel = 2,
  regionSuffix,
}: LanguageChoiceProps) {
  const headingId = useId()
  return (
    <nav ref={ref} className={styles.choice} {...regionNameProps(headingId, heading, regionSuffix)}>
      <div className={styles.headingRow}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={globe.src} width={globe.width} height={globe.height} alt="" />
        <FooterHeading level={headingLevel} id={headingId} className={styles.heading}>
          {heading}
        </FooterHeading>
      </div>
      <ul className={styles.options}>
        {options.map((option) => {
          const flag = flags[option.language]
          return (
            <li key={option.language}>
              <Link
                href={option.href}
                hrefLang={option.language}
                aria-current={option.current ? 'true' : undefined}
                prefetch={false}
                scroll={false}
                className={[styles.option, option.current ? styles.current : '']
                  .filter(Boolean)
                  .join(' ')}
                onClick={onChoose ? (event) => onChoose(option.language, event) : undefined}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={flag.src}
                  width={flag.width}
                  height={flag.height}
                  alt=""
                  className={styles.flag}
                />
                <span lang={option.language} className={styles.name}>
                  {option.name}
                </span>
                {option.current ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={check.src}
                    width={check.width}
                    height={check.height}
                    alt=""
                    className={styles.tick}
                  />
                ) : null}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
