import { describe, expect, it } from 'vitest'
import { baseSupplies, formatSupplies, nextSupplyCurrency, supplyCurrency, supplyKey, DEFAULT_SUPPLIES } from './supplies'
import type { Base } from './types'

const base = { planetId: 'P', workforceRates: { RAT: 10, H2O: 2.5 }, productionRates: { H2O: 20 } } as unknown as Base
const settings = { ...DEFAULT_SUPPLIES, workforceDays: 3, productionDays: 2 }

describe('baseSupplies', () => {
  it('splits workforce and production, rounds each up and prices them', () => {
    const s = baseSupplies(base, settings, { H2O: { ask: 100 }, RAT: { avg: 50 } })
    expect(s.workforce).toEqual([
      { ticker: 'H2O', amount: 8, unitPrice: 100, estimated: false, cost: 800, off: false },
      { ticker: 'RAT', amount: 30, unitPrice: 50, estimated: true, cost: 1500, off: false },
    ])
    expect(s.production).toEqual([{ ticker: 'H2O', amount: 40, unitPrice: 100, estimated: false, cost: 4000, off: false }])
    expect(s.total).toBe(6300)
    expect(s.unpriced).toBe(0)
  })

  it('counts unpriced materials and skips zero needs', () => {
    const s = baseSupplies(base, { ...settings, workforceDays: 0 }, {})
    expect(s.workforce).toEqual([])
    expect(s.production).toHaveLength(1)
    expect(s.unpriced).toBe(1)
  })
})

describe('switched off rows', () => {
  it('stay listed but do not count towards totals, unpriced counts or the copied text', () => {
    const cfg = { ...settings, off: [supplyKey('P', 'workforce', 'RAT')] }
    const s = baseSupplies(base, cfg, { H2O: { ask: 100 } })
    expect(s.workforce.find((r) => r.ticker === 'RAT')?.off).toBe(true)
    expect(s.total).toBe(4800)
    expect(s.unpriced).toBe(0)
    expect(formatSupplies('X', cfg, s)).not.toContain('RAT')
  })
})

describe('hidden parts', () => {
  it('are left out of rows, totals and the copied text', () => {
    const cfg = { ...settings, hideWorkforce: true }
    const s = baseSupplies(base, cfg, { H2O: { ask: 100 } })
    expect(s.workforce).toEqual([])
    expect(s.total).toBe(4000)
    expect(formatSupplies('X', cfg, s)).not.toContain('Workforce')
  })
})

const R = '-'.repeat(35)

describe('formatSupplies', () => {
  it('lays out both parts as one aligned table with subtotals and a total', () => {
    const text = formatSupplies('Promitor', settings, baseSupplies(base, settings, { H2O: { ask: 100 }, RAT: { avg: 50 } }))
    expect(text).toBe([
      'Promitor - supplies, Hortus CX',
      R,
      'WORKFORCE - 3 days',
      'Material  Amount  Price  Cost (ICA)',
      R,
      'H2O            8    100         800',
      'RAT           30    ~50       1,500',
      R,
      '                Subtotal: 2,300 ICA',
      '',
      'PRODUCTION - 2 days',
      'Material  Amount  Price  Cost (ICA)',
      R,
      'H2O           40    100       4,000',
      R,
      '                Subtotal: 4,000 ICA',
      '',
      'TOTAL: 6,300 ICA',
    ].join('\n'))
  })
})

describe('supply currency', () => {
  it('names the exchange of the chosen currency and falls back to ICA', () => {
    const cfg = { ...DEFAULT_SUPPLIES, currency: 'NCC' }
    expect(formatSupplies('X', cfg, baseSupplies(base, cfg, {}))).toContain('Moria CX')
    expect(supplyCurrency({ currency: 'XXX' })).toBe('ICA')
    expect(nextSupplyCurrency('AIC')).toBe('ICA')
  })
})
