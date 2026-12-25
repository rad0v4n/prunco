import type { Base, Burn } from './types'

export type Flags = Record<string, boolean>
export interface ViewState { left: boolean; right: boolean }
export const DEFAULT_VIEW: ViewState = { left: true, right: true }

// Map and panel flags are on unless switched off; lease is off unless switched on.
export const flagOn = (flags: Flags, id: string) => flags[id] !== false
export const isLease = (flags: Flags, id: string) => flags[id] === true

// Flips every base in the list: all on when any is off, otherwise all off.
export function toggleAll(bases: Base[], flags: Flags): Flags {
  const next = { ...flags }
  const value = bases.some((b) => !flagOn(flags, b.planetId))
  for (const b of bases) next[b.planetId] = value
  return next
}

export const CRITICAL_BURN_DAYS = 3
export const WARN_BURN_DAYS = 7

export const burnLevel = (b?: { days: number }): 'low' | 'warn' | '' =>
  !b ? '' : b.days <= CRITICAL_BURN_DAYS ? 'low' : b.days <= WARN_BURN_DAYS ? 'warn' : ''

export function formatBurn(b?: Burn): string {
  if (!b) return '–'
  return b.days >= 100 ? '99+ d' : `${b.days.toFixed(1)} d`
}

// Hours-granular countdown for the end of the running orders.
export function formatFinish(finishesAt: number | undefined, now: number): string {
  if (finishesAt === undefined) return 'idle'
  const ms = finishesAt - now
  if (ms <= 0) return 'done'
  const h = Math.ceil(ms / 3_600_000)
  if (h < 24) return `${h}h`
  const d = Math.floor(h / 24)
  return h % 24 ? `${d}d ${h % 24}h` : `${d}d`
}

// Lowest burn first; bases without any burn data go last.
export function burnDays(b: Base): number {
  const v = [b.workforceBurn?.days, b.productionBurn?.days].filter((x): x is number => x !== undefined)
  return v.length ? Math.min(...v) : Infinity
}
export const sortByBurn = (bases: Base[]) => [...bases].sort((a, b) => burnDays(a) - burnDays(b) || a.planetName.localeCompare(b.planetName))

// True when the running orders end before the next local midnight.
export function endsBeforeMidnight(finishesAt: number | undefined, now: number): boolean {
  if (finishesAt === undefined) return false
  const midnight = new Date(now)
  midnight.setHours(24, 0, 0, 0)
  return finishesAt < midnight.getTime()
}

// A repeating order restarts on its own, so a finish time that has passed since the last pull
// moves on to the next cycle instead of showing as done.
export function nextFinish(finishesAt: number | undefined, cycleMs: number | undefined, now: number): number | undefined {
  if (finishesAt === undefined || !cycleMs || cycleMs <= 0 || finishesAt > now) return finishesAt
  return finishesAt + (Math.floor((now - finishesAt) / cycleMs) + 1) * cycleMs
}
