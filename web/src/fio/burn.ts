import type { Burn, Incoming, Lines } from '../types'
import type { PlanetWorkforce, ProductionLine, ProductionOrder } from './types'

export const MS_PER_DAY = 24 * 60 * 60 * 1000

// When the running order next completes. FIO can report a recurring order's last completion,
// which is already past, so it is rolled forward by whole cycles to the next one.
export function completion(o: ProductionOrder, now: number): number | undefined {
  if (o.CompletionEpochMs == null) return undefined
  let at = o.CompletionEpochMs
  const d = o.DurationMs ?? 0
  if (o.Recurring && d > 0 && at <= now) at += (Math.floor((now - at) / d) + 1) * d
  return at
}

const cycleOf = (o: ProductionOrder) => (o.Recurring && (o.DurationMs ?? 0) > 0 ? o.DurationMs! : undefined)
const running = (o: ProductionOrder) => o.StartedEpochMs != null && !o.IsHalted

// The shortest time any consumed material lasts; undefined when nothing is consumed.
export function burnDays(perDay: Record<string, number>, storage: Record<string, number>): Burn | undefined {
  let out: Burn | undefined
  for (const [ticker, rate] of Object.entries(perDay)) {
    if (rate <= 0) continue
    const days = (storage[ticker] ?? 0) / rate
    if (!out || days < out.days || (days === out.days && ticker < out.ticker)) out = { days, ticker }
  }
  return out
}

// Workforce consumption per day of every material at one base.
export function workforceRates(wf: PlanetWorkforce[] | undefined, siteId: string, planetId: string): Record<string, number> {
  const perDay: Record<string, number> = {}
  for (const p of wf ?? []) {
    if (p.SiteId !== siteId && p.PlanetNaturalId !== planetId) continue
    for (const lvl of p.Workforces ?? []) {
      for (const n of lvl.WorkforceNeeds ?? []) perDay[n.MaterialTicker] = (perDay[n.MaterialTicker] ?? 0) + n.UnitsPerInterval
    }
  }
  return perDay
}

export interface LineStats {
  lines: Lines
  finishesAt?: number
  finishesCycleMs?: number
  productionRates: Record<string, number>
  incoming: Record<string, Incoming>
}

// Looks only at orders that are running now (incoming is what they will produce); queued orders do not extend finishesAt.
// Order slots run in parallel, so production consumption adds up the running orders' own rates.
export function lineStats(lines: ProductionLine[], now: number): LineStats {
  const stats: Lines = { total: 0, running: 0 }
  const incoming: Record<string, Incoming> = {}
  const rates: Record<string, number> = {}
  let finishesAt: number | undefined
  let finishesCycleMs: number | undefined
  for (const line of lines) {
    let runningHere = 0
    for (const o of line.Orders ?? []) {
      if (!running(o)) continue
      runningHere++
      const at = completion(o, now)
      for (const out of o.Outputs ?? []) {
        const inc = (incoming[out.MaterialTicker] ??= { amount: 0 })
        inc.amount += out.MaterialAmount
        if (at !== undefined && (inc.finishesAt === undefined || at > inc.finishesAt)) {
          inc.finishesAt = at
          inc.cycleMs = cycleOf(o)
        }
      }
      if (at !== undefined && (finishesAt === undefined || at > finishesAt)) {
        finishesAt = at
        finishesCycleMs = cycleOf(o)
      }
      // Every running order consumes its own inputs once per its own duration.
      const d = o.DurationMs ?? 0
      if (d > 0) for (const i of o.Inputs ?? []) rates[i.MaterialTicker] = (rates[i.MaterialTicker] ?? 0) + (i.MaterialAmount / d) * MS_PER_DAY
    }
    stats.running += runningHere
    stats.total += Math.max(line.Capacity ?? 0, runningHere)
  }
  for (const t of Object.keys(rates)) rates[t] = Math.round(rates[t] * 1e6) / 1e6
  return { lines: stats, finishesAt, finishesCycleMs, productionRates: rates, incoming }
}
