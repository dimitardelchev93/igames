import 'server-only'

import type { FavouritesResponse } from '@/features/account/api/contract'

import { isGameIdOfAcceptableSize } from '../catalogue/knownGameIds'
import { errorAnswer, jsonAnswer, noContentAnswer } from '../http/accountResponses'
import { privateAccountEndpoint } from './accountEndpoint'

type GameParams = Readonly<{ gameId: string }>

export const listFavouritesEndpoint = privateAccountEndpoint({ changesState: false }, (context) => {
  const body: FavouritesResponse = { gameIds: context.runtime.accounts.favourites(context.session) }
  return jsonAnswer(200, body)
})

/** "Put this game in the list": a second request with the same game changes nothing. */
export const saveFavouriteEndpoint = privateAccountEndpoint<GameParams>(
  { changesState: true },
  async (context) => {
    const { gameId } = context.params
    if (!isGameIdOfAcceptableSize(gameId)) {
      return errorAnswer('unknown_game')
    }
    const outcome = await context.runtime.accounts.saveFavourite(context.session, gameId)
    return outcome.kind === 'saved' ? noContentAnswer() : errorAnswer('unknown_game')
  },
)

/**
 * "Remove this game from the list": safe to repeat, and also for a game that
 * is not in the list, so a game that left the catalogue can still be removed.
 */
export const removeFavouriteEndpoint = privateAccountEndpoint<GameParams>(
  { changesState: true },
  (context) => {
    const { gameId } = context.params
    if (!isGameIdOfAcceptableSize(gameId)) {
      return errorAnswer('invalid_request')
    }
    context.runtime.accounts.removeFavourite(context.session, gameId)
    return noContentAnswer()
  },
)
