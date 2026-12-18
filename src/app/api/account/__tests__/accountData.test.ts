/**
 * @jest-environment node
 */
import * as favouriteRoute from '../favourites/[gameId]/route'
import * as notificationReadRoute from '../notifications/[itemId]/read/route'
import * as notificationsRoute from '../notifications/route'
import * as rewardReadRoute from '../rewards/[itemId]/read/route'
import * as rewardsRoute from '../rewards/route'
import {
  NO_PARAMS,
  apiRequest,
  cookieHeaderFrom,
  readJson,
  routeContext,
} from './accountApiHarness'
import { DEMO_ALIAS, DEMO_PASSWORD, createAccountApiDriver } from './accountApiDriver'

/**
 * Favourites, the seeded demo account, the isolation of accounts and the
 * checks of each private request and each write.
 */
const api = createAccountApiDriver()
const {
  clock,
  observe,
  readSession,
  signIn,
  registeredCookie,
  listFavourites,
  putFavourite,
  deleteFavourite,
  deleteAccount,
} = api

beforeAll(api.start)
afterAll(api.stop)

describe('favourites', () => {
  it('puts a game in the list one time, however often the request repeats', async () => {
    const cookie = await registeredCookie('fav-user')

    expect((await putFavourite(cookie, 'kings-jackpots')).status).toBe(204)
    expect((await putFavourite(cookie, 'kings-jackpots')).status).toBe(204)
    expect(await readJson(await listFavourites(cookie))).toEqual({ gameIds: ['kings-jackpots'] })
  })

  it('removes a game, and a repeated removal is also accepted', async () => {
    const cookie = await registeredCookie('fav-remover')
    await putFavourite(cookie, 'sweet-bonanza-1000')

    expect((await deleteFavourite(cookie, 'sweet-bonanza-1000')).status).toBe(204)
    expect((await deleteFavourite(cookie, 'sweet-bonanza-1000')).status).toBe(204)
    expect(await readJson(await listFavourites(cookie))).toEqual({ gameIds: [] })
  })

  it('refuses a game that the catalogue does not know, even of a valid form', async () => {
    const cookie = await registeredCookie('fav-unknown')
    const response = await putFavourite(cookie, 'not-a-real-game')

    expect(response.status).toBe(400)
    expect(await readJson(response)).toMatchObject({ error: { code: 'unknown_game' } })
    expect(await readJson(await listFavourites(cookie))).toEqual({ gameIds: [] })
  })

  it('lists the newest save first', async () => {
    const cookie = await registeredCookie('fav-order')
    await putFavourite(cookie, 'kings-jackpots')
    clock.advance(1000)
    await putFavourite(cookie, 'sweet-bonanza-1000')

    expect(await readJson(await listFavourites(cookie))).toEqual({
      gameIds: ['sweet-bonanza-1000', 'kings-jackpots'],
    })
  })
})

describe('the seeded demo account', () => {
  async function demoCookie(): Promise<string> {
    const response = await signIn(DEMO_ALIAS, DEMO_PASSWORD)
    expect(response.status).toBe(200)
    return cookieHeaderFrom(response)
  }

  it('has the reference values and the known seed favourites', async () => {
    const response = await signIn('Demo-Tester', DEMO_PASSWORD)

    expect(await readJson(response)).toEqual({
      account: {
        alias: DEMO_ALIAS,
        initials: 'AP',
        level: 7,
        progressPercent: 82,
        nextRewardFreeSpins: 10,
        unreadRewards: 2,
        unreadNotifications: 2,
      },
    })
    expect(await readJson(await listFavourites(cookieHeaderFrom(response)))).toEqual({
      gameIds: ['sweet-bonanza-1000', 'kings-jackpots'],
    })
  })

  it('keeps a read mark after the next sign-in, and a repeated mark changes nothing', async () => {
    const cookie = await demoCookie()
    const markReward = () =>
      rewardReadRoute
        .PUT(
          apiRequest('PUT', '/api/account/rewards/welcome-free-spins/read', { cookie }),
          routeContext({ itemId: 'welcome-free-spins' }),
        )
        .then(observe)

    expect((await markReward()).status).toBe(204)
    expect((await markReward()).status).toBe(204)
    const nextSignIn = await demoCookie()
    expect(nextSignIn).not.toBe(cookie)
    expect(await readJson(await readSession(nextSignIn))).toMatchObject({
      account: { unreadRewards: 1, unreadNotifications: 2 },
    })
    expect(
      await readJson(
        await rewardsRoute.GET(apiRequest('GET', '/api/account/rewards', { cookie }), NO_PARAMS),
      ),
    ).toEqual({
      items: [
        { id: 'welcome-free-spins', read: true },
        { id: 'level-up-bonus', read: false },
      ],
    })
  })

  it('cannot be deleted through the API', async () => {
    const response = await deleteAccount(await demoCookie(), DEMO_PASSWORD)

    expect(response.status).toBe(403)
    expect(await readJson(response)).toMatchObject({ error: { code: 'demo_account_protected' } })
  })
})

describe('isolation of accounts', () => {
  it('keeps the favourites and the items of one account from another', async () => {
    const first = await registeredCookie('first-account')
    const second = await registeredCookie('second-account')
    await putFavourite(first, 'kings-jackpots')

    const markOfOther = await notificationReadRoute.PUT(
      apiRequest('PUT', '/api/account/notifications/new-games/read', { cookie: second }),
      routeContext({ itemId: 'new-games' }),
    )

    expect(await readJson(await listFavourites(second))).toEqual({ gameIds: [] })
    expect(markOfOther.status).toBe(404)
    expect(
      await readJson(
        await notificationsRoute.GET(
          apiRequest('GET', '/api/account/notifications', { cookie: second }),
          NO_PARAMS,
        ),
      ),
    ).toEqual({ items: [] })
  })
})

describe('private requests with no valid session', () => {
  it('refuse with unauthenticated and change nothing', async () => {
    const noCookie = await listFavourites('')
    const save = await putFavourite('igames-session=not-a-token', 'kings-jackpots')

    expect(noCookie.status).toBe(401)
    expect(save.status).toBe(401)
    expect(await readJson(save)).toMatchObject({ error: { code: 'unauthenticated' } })
    expect(save.headers.getSetCookie()).toHaveLength(2)
  })
})

describe('requests from another origin', () => {
  it.each([
    ['no custom header', { 'X-IGames-Request': null }],
    ['a wrong custom header value', { 'X-IGames-Request': 'yes' }],
    ['no Origin', { Origin: null }],
    ['another site', { Origin: 'https://attacker.example', 'Sec-Fetch-Site': 'cross-site' }],
    [
      'a sibling subdomain',
      { Origin: 'http://other.localhost:3382', 'Sec-Fetch-Site': 'same-site' },
    ],
    ['a same-site fetch with the right Origin', { 'Sec-Fetch-Site': 'same-site' }],
    ['a user-started request', { 'Sec-Fetch-Site': 'none' }],
  ])('refuses a write with %s', async (_case, headers) => {
    const cookie = await registeredCookie(`origin-${Math.random().toString(36).slice(2, 10)}`)
    const response = await favouriteRoute.PUT(
      apiRequest('PUT', '/api/account/favourites/kings-jackpots', { cookie, headers }),
      routeContext({ gameId: 'kings-jackpots' }),
    )

    expect(response.status).toBe(403)
    expect(await readJson(response)).toMatchObject({ error: { code: 'forbidden_origin' } })
    expect(await readJson(await listFavourites(cookie))).toEqual({ gameIds: [] })
  })

  it('accepts a write with no Sec-Fetch-Site from an older browser when the rest passes', async () => {
    const cookie = await registeredCookie('older-browser')
    const response = await putFavourite(cookie, 'kings-jackpots')
    const withoutFetchSite = await favouriteRoute.PUT(
      apiRequest('PUT', '/api/account/favourites/sweet-bonanza-1000', {
        cookie,
        headers: { 'Sec-Fetch-Site': null },
      }),
      routeContext({ gameId: 'sweet-bonanza-1000' }),
    )

    expect(response.status).toBe(204)
    expect(withoutFetchSite.status).toBe(204)
  })
})

describe('secrets in answers and logs', () => {
  it('puts no password, hash, secret or token in an answer or a log line', () => {
    expect(api.observedText.length).toBeGreaterThan(0)
    expect(api.logLines).toContain('[accounts] accounts on')
    expect(api.findSecretLeaks()).toEqual({ answers: [], logs: [] })
  })
})
