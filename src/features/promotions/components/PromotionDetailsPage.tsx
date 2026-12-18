import type { ReactNode } from 'react'

import { PageFrame } from '@/components/layout/PageFrame'
import { PageHeading } from '@/components/layout/PageHeading'

import { PromotionDetails, type PromotionDetailsProps } from './PromotionDetails'

export type PromotionDetailsPageProps = Omit<PromotionDetailsProps, 'heading'> &
  Readonly<{ header?: ReactNode; footer?: ReactNode }>

/** The page of one promotion in the frame of the site. */
export function PromotionDetailsPage({ header, footer, ...details }: PromotionDetailsPageProps) {
  return (
    <PageFrame header={header} footer={footer} centerContent>
      <PromotionDetails {...details} heading={<PageHeading>{details.text.heading}</PageHeading>} />
    </PageFrame>
  )
}
