import type { Base, Price } from './types'

export const SUPPLY_CX = 'IC1' // Hortus Station
export const SUPPLY_CURRENCY = 'ICA'

// off lists the rows switched off by clicking them, as supplyKey values.
export interface SupplySettings { workforceDays: number; productionDays: number; leases: boolean; off?: string[]; hideWorkforce?: boolean; hideProduction?: boolean }
export const DEFAULT_SUPPLIES: SupplySettings = { workforceDays: 7, productionDays: 7, leases: false }

export type Part = 'workforce' | 'production'
export const supplyKey = (planetId: string, part: Part, ticker: string) => `${planetId}|${part}|${ticker}`

export type Mode = 'overview' | 'tools'
export type Tool = 'supplies'

export interface SupplyRow {
  ticker: string
  amount: number
  unitPrice?: number
  estimated: boolean // the price is the market average because nobody is selling
  cost?: number
  off: boolean // greyed out: not counted in any total
}

export interface BaseSupplies { workforce: SupplyRow[]; production: SupplyRow[]; total: number; unpriced: number }

const need = (perDay: number | undefined, days: number) => Math.max(0, Math.ceil((perDay ?? 0) * Math.max(0, days) - 1e-9)) + 0

function rowsFor(rates: Record<string, number> | undefined, days: number, prices: Record<string, Price>, off: (ticker: string) => boolean): SupplyRow[] {
  const rows: SupplyRow[] = []
  for (const [ticker, perDay] of Object.entries(rates ?? {})) {
    const amount = need(perDay, days)
    if (amount === 0) continue
    const p = prices[ticker]
    const unitPrice = p?.ask ?? p?.avg
    rows.push({ ticker, amount, unitPrice, estimated: p?.ask === undefined && unitPrice !== undefined, cost: unitPrice === undefined ? undefined : unitPrice * amount, off: off(ticker) })
  }
  return rows.sort((a, c) => a.ticker.localeCompare(c.ticker))
}

export const totalCost = (rows: SupplyRow[]) => rows.reduce((sum, r) => sum + (r.off ? 0 : r.cost ?? 0), 0)

// Everything the base consumes for the chosen number of days, split into workforce and production and priced at the exchange ask.
export function baseSupplies(b: Base, s: SupplySettings, prices: Record<string, Price>): BaseSupplies {
  const off = new Set(s.off ?? [])
  const workforce = s.hideWorkforce ? [] : rowsFor(b.workforceRates, s.workforceDays, prices, (t) => off.has(supplyKey(b.planetId, 'workforce', t)))
  const production = s.hideProduction ? [] : rowsFor(b.productionRates, s.productionDays, prices, (t) => off.has(supplyKey(b.planetId, 'production', t)))
  const all = [...workforce, ...production].filter((r) => !r.off)
  return { workforce, production, total: totalCost(all), unpriced: all.filter((r) => r.cost === undefined).length }
}

const num = (n: number) => Math.round(n).toLocaleString('en-US')
const priceText = (r: SupplyRow) =>
  r.unitPrice === undefined ? '-' : `${r.estimated ? '~' : ''}${r.unitPrice.toLocaleString('en-US', { maximumFractionDigits: 2 })}`

// Plain-text table with shared column widths for pasting into chat or a document (rows switched off are left out).
export function formatSupplies(name: string, s: SupplySettings, sup: BaseSupplies): string {
  const parts = [
    ...(s.hideWorkforce ? [] : [{ title: `WORKFORCE - ${s.workforceDays} days`, rows: sup.workforce.filter((r) => !r.off) }]),
    ...(s.hideProduction ? [] : [{ title: `PRODUCTION - ${s.productionDays} days`, rows: sup.production.filter((r) => !r.off) }]),
  ]
  const cells = parts.flatMap((p) => p.rows).map((r) => [r.ticker, num(r.amount), priceText(r), r.cost === undefined ? '-' : num(r.cost)])
  const head = ['Material', 'Amount', 'Price', `Cost (${SUPPLY_CURRENCY})`]
  const widths = head.map((h, i) => Math.max(h.length, ...cells.map((c) => c[i].length)))
  const line = (c: string[]) => c.map((v, i) => (i === 0 ? v.padEnd(widths[i]) : v.padStart(widths[i]))).join('  ')
  const width = line(head).length
  const rule = '-'.repeat(width)
  const out = [`${name} - supplies, Hortus CX`, rule]
  for (const p of parts) {
    out.push(p.title, line(head), rule)
    if (p.rows.length === 0) out.push('(nothing)')
    for (const r of p.rows) out.push(line([r.ticker, num(r.amount), priceText(r), r.cost === undefined ? '-' : num(r.cost)]))
    out.push(rule, `Subtotal: ${num(totalCost(p.rows))} ${SUPPLY_CURRENCY}`.padStart(width), '')
  }
  out.push(`TOTAL: ${num(sup.total)} ${SUPPLY_CURRENCY}${sup.unpriced > 0 ? ' (+ unpriced materials)' : ''}`)
  return out.join('\n')
}
