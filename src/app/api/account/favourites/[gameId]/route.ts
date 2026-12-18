import {
  removeFavouriteEndpoint,
  saveFavouriteEndpoint,
} from '@/lib/server/endpoints/favouriteEndpoints'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const PUT = saveFavouriteEndpoint
export const DELETE = removeFavouriteEndpoint
