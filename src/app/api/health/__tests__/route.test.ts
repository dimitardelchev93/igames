/**
 * @jest-environment node
 */
import { GET } from '../route'

describe('GET /api/health', () => {
  it('reports that the service is up', async () => {
    const response = GET()

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ status: 'ok' })
  })

  it('forbids every cache from storing the response', () => {
    const response = GET()

    expect(response.headers.get('Cache-Control')).toBe('no-store')
  })
})
