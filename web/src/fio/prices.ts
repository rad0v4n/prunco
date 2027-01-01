import type { Price } from '../types'
import { fio, type Fetch } from './client'
import type { ExchangePrice } from './types'

const TTL = 5 * 60 * 1000

// Picks the entries of one exchange, keyed by material ticker. Ask is the cheapest seller, avg the fallback.
export function pricesFor(all: ExchangePrice[], cx: string): Record<string, Price> {
  const out: Record<string, Price> = {}
  for (const p of all) {
    if (p.ExchangeCode === cx) out[p.MaterialTicker] = { ask: p.Ask ?? undefined, avg: p.PriceAverage ?? undefined }
  }
  return out
}

let cache: { at: number; all: ExchangePrice[] } | null = null

// The exchange table is large, so it is kept in memory for a few minutes.
export async function getPrices(cx: string, f?: Fetch, now = Date.now()): Promise<Record<string, Price>> {
  if (!cache || now - cache.at > TTL) {
    try {
      cache = { at: now, all: await fio.exchangePrices(f) }
    } catch (e) {
      if (!cache) throw e // otherwise keep serving the older table
    }
  }
  return pricesFor(cache!.all, cx.toUpperCase())
}

export const resetPriceCache = () => { cache = null }
