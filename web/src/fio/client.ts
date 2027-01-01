import type { ExchangePrice, Liquid, PlanetWorkforce, ProductionLine, Site, StorageBlock } from './types'

export const FIO_URL = 'https://rest.fnar.net'

export class UnauthorizedError extends Error {
  constructor() {
    super('FIO rejected the username or API key')
    this.name = 'UnauthorizedError'
  }
}

export type Fetch = (input: string, init?: RequestInit) => Promise<Response>

// Fetches a FIO path and parses the JSON. The key, when set, goes in the Authorization header as FIO expects.
export async function fioGet<T>(path: string, key = '', fetchFn: Fetch = (i, o) => fetch(i, o)): Promise<T[]> {
  const res = await fetchFn(FIO_URL + path, key ? { headers: { Authorization: key } } : undefined)
  if (res.status === 401 || res.status === 403) throw new UnauthorizedError()
  if (res.status === 204) return []
  if (!res.ok) throw new Error(`FIO ${path} returned ${res.status}: ${(await res.text().catch(() => '')).slice(0, 200)}`)
  return ((await res.json()) ?? []) as T[]
}

const user = (name: string) => encodeURIComponent(name)

export const fio = {
  sites: (u: string, key: string, f?: Fetch) => fioGet<Site>(`/sites/${user(u)}`, key, f),
  production: (u: string, key: string, f?: Fetch) => fioGet<ProductionLine>(`/production/${user(u)}`, key, f),
  storage: (u: string, key: string, f?: Fetch) => fioGet<StorageBlock>(`/storage/${user(u)}`, key, f),
  liquid: (u: string, key: string, f?: Fetch) => fioGet<Liquid>(`/rain/userliquid/${user(u)}`, key, f),
  workforce: (u: string, key: string, f?: Fetch) => fioGet<PlanetWorkforce>(`/workforce/${user(u)}`, key, f),
  exchangePrices: (f?: Fetch) => fioGet<ExchangePrice>('/exchange/all', '', f),
}
