import 'server-only'

import type { AccountItemKind, AccountItemsResponse } from '@/features/account/api/contract'

import { errorAnswer, jsonAnswer, noContentAnswer } from '../http/accountResponses'
import { privateAccountEndpoint, type RouteHandler } from './accountEndpoint'

type ItemParams = Readonly<{ itemId: string }>

const ITEM_ID_PATTERN = /^[a-z0-9-]{1,64}$/

/** The list of rewards or notifications of the account, with read marks. */
export function listItemsEndpoint(kind: AccountItemKind): RouteHandler<Record<string, never>> {
  return privateAccountEndpoint({ changesState: false }, (context) => {
    const body: AccountItemsResponse = {
      items: context.runtime.accounts.items(context.session, kind),
    }
    return jsonAnswer(200, body)
  })
}

/**
 * Sets the read mark of one item; safe to repeat. An item of another account
 * gives the same `not_found` as an item that does not exist.
 */
export function markItemReadEndpoint(kind: AccountItemKind): RouteHandler<ItemParams> {
  return privateAccountEndpoint<ItemParams>({ changesState: true }, (context) => {
    const { itemId } = context.params
    if (!ITEM_ID_PATTERN.test(itemId)) {
      return errorAnswer('not_found')
    }
    const outcome = context.runtime.accounts.markItemRead(context.session, kind, itemId)
    return outcome.kind === 'marked' ? noContentAnswer() : errorAnswer('not_found')
  })
}
