import { listItemsEndpoint } from '@/lib/server/endpoints/itemEndpoints'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const GET = listItemsEndpoint('notification')
