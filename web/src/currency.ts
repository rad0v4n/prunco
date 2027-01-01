import type { Snapshot } from './types'

export const MAIN_CURRENCY = 'ICA'

// Currencies the snapshot has a balance for, the main one first.
export function currencyList(snap: Pick<Snapshot, 'ica' | 'currencies'> | null): string[] {
  const all = new Set(Object.keys(snap?.currencies ?? {}))
  if (snap?.ica !== undefined) all.add(MAIN_CURRENCY)
  return [...all].sort((a, b) => (a === MAIN_CURRENCY ? -1 : b === MAIN_CURRENCY ? 1 : a.localeCompare(b)))
}

// The currency after `current` in the list; falls back to the main one when it is no longer available.
export function nextCurrency(list: string[], current: string): string {
  const i = list.indexOf(current)
  return list.length === 0 ? MAIN_CURRENCY : list[(i + 1) % list.length]
}

export function balanceOf(snap: Pick<Snapshot, 'ica' | 'currencies'>, currency: string): number | undefined {
  return snap.currencies?.[currency] ?? (currency === MAIN_CURRENCY ? snap.ica : undefined)
}
