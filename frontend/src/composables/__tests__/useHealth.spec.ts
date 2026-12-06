import { describe, expect, it, vi } from 'vitest'

import { useHealth } from '../useHealth'

const healthy = { status: 'ok', services: { database: 'ok', redis: 'ok' } }

function mockFetch(body: unknown, ok = true) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok, json: () => Promise.resolve(body) }))
}

describe('useHealth', () => {
  it('stores the health payload when the API is healthy', async () => {
    mockFetch(healthy)
    const { health, error, loading, check } = useHealth()

    await check()

    expect(health.value).toEqual(healthy)
    expect(error.value).toBe(false)
    expect(loading.value).toBe(false)
    expect(fetch).toHaveBeenCalledWith('/api/health', expect.anything())
  })

  it('flags an error when the API responds with a failure status', async () => {
    mockFetch({ ...healthy, status: 'down' }, false)
    const { error, check } = useHealth()

    await check()

    expect(error.value).toBe(true)
  })

  it('flags an error when the request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network')))
    const { health, error, check } = useHealth()

    await check()

    expect(health.value).toBeNull()
    expect(error.value).toBe(true)
  })
})
