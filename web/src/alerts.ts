import type { Alert, AlertOp, Base } from './types'

export const OP_LABEL: Record<AlertOp, string> = { eq: 'is equal to', lt: 'is lower than', gt: 'is higher than' }

export const currentAmount = (a: Alert, bases: Base[]) =>
  bases.find((b) => b.planetId === a.base)?.storage[a.ticker] ?? 0

export function isTriggered(a: Alert, bases: Base[]): boolean {
  const cur = currentAmount(a, bases)
  return a.op === 'eq' ? cur === a.amount : a.op === 'lt' ? cur < a.amount : cur > a.amount
}

// Stock of every material the given bases currently output, summed across those bases.
// incoming is what the running orders will add once they finish.
export function outputTotals(bases: Base[]): { ticker: string; amount: number; incoming: number }[] {
  const totals = new Map<string, { amount: number; incoming: number }>()
  for (const b of bases) {
    for (const t of b.outputs) {
      const cur = totals.get(t) ?? { amount: 0, incoming: 0 }
      totals.set(t, { amount: cur.amount + (b.storage[t] ?? 0), incoming: cur.incoming + (b.incoming?.[t]?.amount ?? 0) })
    }
  }
  return [...totals].map(([ticker, v]) => ({ ticker, ...v })).sort((a, b) => a.ticker.localeCompare(b.ticker))
}
