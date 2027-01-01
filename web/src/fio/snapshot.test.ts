import { describe, expect, it } from 'vitest'
import { burnDays, completion, lineStats } from './burn'
import { buildSnapshot, currencyBalances, icaBalance, systemOf, type History } from './snapshot'
import type { ProductionLine, ProductionOrder, Site, StorageBlock } from './types'

const DAY = 24 * 60 * 60 * 1000
const amt = (MaterialTicker: string, MaterialAmount = 0) => ({ MaterialTicker, MaterialAmount })
const sites: Site[] = [{ SiteId: 's1', PlanetIdentifier: 'VH-331a', PlanetName: 'Promitor' }]
const store = (items: [string, number][]): StorageBlock[] => [{ AddressableId: 's1', Type: 'STORE', StorageItems: items.map(([t, n]) => amt(t, n)) }]

describe('buildSnapshot', () => {
  it('falls back to the last-made output when nothing is running', () => {
    const stor: StorageBlock[] = [...store([['GRN', 2000]]), { AddressableId: 's1', Type: 'WAREHOUSE_STORE', StorageItems: [amt('GRN', 5)] }]
    const hist: History = {}
    const now = new Date()
    const prod: ProductionLine[] = [{ SiteId: 's1', Orders: [{ Inputs: [amt('H2O')], Outputs: [amt('GRN')], StartedEpochMs: 1 }] }]
    let b = buildSnapshot('u', now, sites, prod, stor, undefined, hist).bases[0]
    expect(b).toMatchObject({ making: true, outputs: ['GRN'], inputs: ['H2O'], system: 'VH-331' })
    expect(b.storage.GRN).toBe(2000)

    b = buildSnapshot('u', now, sites, [], stor, undefined, hist).bases[0]
    expect(b).toMatchObject({ making: false, outputs: ['GRN'], produced: ['GRN'] })
  })

  it('computes burn, lines and finish time, ignoring queued and halted orders', () => {
    const wf = [{ SiteId: 's1', Workforces: [
      { WorkforceNeeds: [{ MaterialTicker: 'RAT', UnitsPerInterval: 10 }, { MaterialTicker: 'DW', UnitsPerInterval: 5 }] },
      { WorkforceNeeds: [{ MaterialTicker: 'RAT', UnitsPerInterval: 5 }] },
    ] }]
    const c1 = 5 * DAY
    const c2 = 9 * DAY
    const prod: ProductionLine[] = [
      { SiteId: 's1', Capacity: 3, Orders: [
        { Inputs: [amt('H2O', 20)], Outputs: [amt('GRN', 452)], StartedEpochMs: 1, CompletionEpochMs: c1, DurationMs: DAY },
        { Inputs: [amt('H2O', 20)], CompletionEpochMs: c2, DurationMs: DAY }, // queued
      ] },
      { SiteId: 's1', Orders: [{ StartedEpochMs: 1, IsHalted: true, CompletionEpochMs: c2, DurationMs: DAY }] },
    ]
    const stor = store([['RAT', 30], ['DW', 100], ['H2O', 60]])
    let b = buildSnapshot('u', new Date(), sites, prod, stor, wf, {}).bases[0]
    expect(b.lines).toEqual({ total: 3, running: 1 })
    expect(b.incoming?.GRN).toMatchObject({ amount: 452, finishesAt: c1 })
    expect(b.finishesAt).toBe(c1)
    expect(b.workforceBurn).toEqual({ ticker: 'RAT', days: 2 })
    expect(b.productionBurn).toEqual({ ticker: 'H2O', days: 3 }) // 20 per day, 60 in stock

    b = buildSnapshot('u', new Date(), sites, [], stor, undefined, {}).bases[0]
    expect(b.workforceBurn).toBeUndefined()
    expect(b.productionBurn).toBeUndefined()
    expect(b.finishesAt).toBeUndefined()
    expect(b.lines.total).toBe(0)
  })

  it('matches production lines that only carry the planet id', () => {
    const prod: ProductionLine[] = [{ PlanetNaturalId: 'VH-331a', Orders: [{ Outputs: [amt('GRN')], StartedEpochMs: 1 }] }]
    expect(buildSnapshot('u', new Date(), sites, prod, [], undefined, {}).bases[0].outputs).toEqual(['GRN'])
  })
})

describe('production slots', () => {
  it('run in parallel, so four 10/day orders burn 40/day', () => {
    const o = (): ProductionOrder => ({ Inputs: [amt('H2O', 10)], StartedEpochMs: 1, CompletionEpochMs: DAY, DurationMs: DAY, Recurring: true })
    const { productionRates } = lineStats([{ Capacity: 4, Orders: [o(), o(), o(), o()] }], 0)
    expect(burnDays(productionRates, { H2O: 80 })).toEqual({ ticker: 'H2O', days: 2 })
  })
  it('rolls a recurring completion forward by whole cycles', () => {
    const o: ProductionOrder = { CompletionEpochMs: 1000, DurationMs: 300, Recurring: true }
    expect(completion(o, 1700)).toBe(1900)
    expect(completion({ ...o, Recurring: false }, 1700)).toBe(1000)
  })
})

describe('balances', () => {
  it('prefers wallet entries for ICA', () => {
    expect(icaBalance([{ Source: 'WALLET.IC1', Currency: 'AIC', Amount: 5 }])).toBeUndefined()
    expect(icaBalance([
      { Source: 'WALLET.IC1', Currency: 'ICA', Amount: 100 },
      { Source: 'WALLET.NC1', Currency: 'NCC', Amount: 7 },
      { Source: 'OTHER', Currency: 'ICA', Amount: 50 },
    ])).toBe(100)
  })
  it('sums wallets per currency', () => {
    expect(currencyBalances([
      { Source: 'WALLET.IC1', Currency: 'ICA', Amount: 100 },
      { Source: 'WALLET.AI1', Currency: 'AIC', Amount: 7 },
      { Source: 'OTHER', Currency: 'NCC', Amount: 50 },
    ])).toEqual({ ICA: 100, AIC: 7 })
    expect(currencyBalances([])).toBeUndefined()
  })
  it('derives the system from a planet id', () => {
    expect(systemOf('VH-331a')).toBe('VH-331')
    expect(systemOf('OT-580')).toBe('OT-580')
  })
})
