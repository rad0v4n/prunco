import type { Alert, AlertOp, Base } from './types'

export const OP_LABEL: Record<AlertOp, string> = { eq: 'is equal to', lt: 'is lower than', gt: 'is higher than' }

export const currentAmount = (a: Alert, bases: Base[]) =>
  bases.find((b) => b.planetId === a.base)?.storage[a.ticker] ?? 0

export function isTriggered(a: Alert, bases: Base[]): boolean {
  const cur = currentAmount(a, bases)
  return a.op === 'eq' ? cur === a.amount : a.op === 'lt' ? cur < a.amount : cur > a.amount
}

// Stock of every material the given bases currently output, summed across those bases.
export function outputTotals(bases: Base[]): { ticker: string; amount: number }[] {
  const totals = new Map<string, number>()
  for (const b of bases) {
    for (const t of b.outputs) totals.set(t, (totals.get(t) ?? 0) + (b.storage[t] ?? 0))
  }
  return [...totals].map(([ticker, amount]) => ({ ticker, amount })).sort((a, b) => a.ticker.localeCompare(b.ticker))
}
