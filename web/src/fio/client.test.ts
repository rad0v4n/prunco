import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fioGet, UnauthorizedError } from './client'
import { getPrices, pricesFor, resetPriceCache } from './prices'
import { syncNow } from './sync'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

describe('fioGet', () => {
  it('sends the key as Authorization only when given', async () => {
    const f = vi.fn(async () => json([1]))
    await fioGet('/a', 'secret', f)
    await fioGet('/b', '', f)
    expect(f).toHaveBeenNthCalledWith(1, 'https://rest.fnar.net/a', { headers: { Authorization: 'secret' } })
    expect(f).toHaveBeenNthCalledWith(2, 'https://rest.fnar.net/b', undefined)
  })
  it('maps 401/403 to UnauthorizedError, 204 to empty and other codes to an error', async () => {
    await expect(fioGet('/x', 'k', async () => new Response(null, { status: 401 }))).rejects.toBeInstanceOf(UnauthorizedError)
    await expect(fioGet('/x', 'k', async () => new Response(null, { status: 403 }))).rejects.toBeInstanceOf(UnauthorizedError)
    expect(await fioGet('/x', 'k', async () => new Response(null, { status: 204 }))).toEqual([])
    await expect(fioGet('/x', 'k', async () => new Response('boom', { status: 500 }))).rejects.toThrow('500: boom')
  })
})

describe('prices', () => {
  beforeEach(resetPriceCache)
  it('filters one exchange and keeps asks and averages', () => {
    const got = pricesFor([
      { MaterialTicker: 'H2O', ExchangeCode: 'IC1', Ask: 12.5, PriceAverage: 10 },
      { MaterialTicker: 'H2O', ExchangeCode: 'NC1' },
      { MaterialTicker: 'RAT', ExchangeCode: 'IC1', Ask: null, PriceAverage: 10 },
    ], 'IC1')
    expect(got).toEqual({ H2O: { ask: 12.5, avg: 10 }, RAT: { ask: undefined, avg: 10 } })
  })
  it('downloads the table once within five minutes and keeps the old one when a refresh fails', async () => {
    const f = vi.fn(async () => json([{ MaterialTicker: 'H2O', ExchangeCode: 'IC1', Ask: 1 }]))
    await getPrices('ic1', f, 0)
    expect(await getPrices('IC1', f, 1000)).toEqual({ H2O: { ask: 1, avg: undefined } })
    expect(f).toHaveBeenCalledTimes(1)
    const failing = vi.fn(async () => json('x', 500))
    expect((await getPrices('IC1', failing, 10 * 60 * 1000)).H2O.ask).toBe(1)
  })
})

describe('syncNow', () => {
  const mem = () => {
    const m = new Map<string, string>()
    return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
  }
  it('requires credentials', async () => {
    await expect(syncNow({ id: 'p', user: 'u', key: ' ' }, mem())).rejects.toThrow('required')
  })
  it('stores the snapshot and history per profile and tolerates missing optional endpoints', async () => {
    const f = vi.fn(async (url: string) => {
      if (url.endsWith('/sites/u')) return json([{ SiteId: 's1', PlanetIdentifier: 'VH-331a', PlanetName: 'Promitor' }])
      if (url.endsWith('/production/u')) return json([{ SiteId: 's1', Orders: [{ Outputs: [{ MaterialTicker: 'GRN', MaterialAmount: 1 }], StartedEpochMs: 1 }] }])
      if (url.endsWith('/storage/u')) return json([])
      return json('no', 500) // liquid and workforce
    })
    vi.stubGlobal('fetch', f)
    const s = mem()
    const snap = await syncNow({ id: 'p', user: 'u', key: 'k' }, s)
    vi.unstubAllGlobals()
    expect(snap.bases[0].outputs).toEqual(['GRN'])
    expect(snap.ica).toBeUndefined()
    expect(JSON.parse(s.m.get('prun.p.p.snapshot')!).user).toBe('u')
    expect(JSON.parse(s.m.get('prun.p.p.history')!)['VH-331a'].lastOutput).toBe('GRN')
  })
})
