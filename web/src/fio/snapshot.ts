import type { Base, Snapshot } from '../types'
import { burnDays, lineStats, workforceRates } from './burn'
import type { Liquid, PlanetWorkforce, ProductionLine, Site, StorageBlock } from './types'

// What a base has produced and consumed so far; kept per planet in the browser.
export interface BaseHistory {
  outputs: Record<string, string> // ticker -> last seen (ISO time)
  inputs: Record<string, string>
  lastOutput: string
}
export type History = Record<string, BaseHistory>

const isWallet = (l: Liquid) => l.Source.toUpperCase().startsWith('WALLET')

// Sums the wallet entries per currency, using every entry when none is a wallet.
export function currencyBalances(liquid: Liquid[]): Record<string, number> | undefined {
  const wallet: Record<string, number> = {}
  const all: Record<string, number> = {}
  for (const l of liquid) {
    all[l.Currency] = (all[l.Currency] ?? 0) + l.Amount
    if (isWallet(l)) wallet[l.Currency] = (wallet[l.Currency] ?? 0) + l.Amount
  }
  if (Object.keys(wallet).length) return wallet
  return Object.keys(all).length ? all : undefined
}

// Sums the ICA wallet entries, falling back to every ICA entry when none is a wallet.
export function icaBalance(liquid: Liquid[]): number | undefined {
  const ica = liquid.filter((l) => l.Currency === 'ICA')
  if (!ica.length) return undefined
  const wallet = ica.filter(isWallet)
  return (wallet.length ? wallet : ica).reduce((s, l) => s + l.Amount, 0)
}

// VH-331a -> VH-331
export const systemOf = (planetNaturalId: string) => planetNaturalId.replace(/[a-z]+$/, '')

const sortedKeys = (m: Record<string, unknown> | Set<string>) => [...(m instanceof Set ? m : Object.keys(m))].sort()

// Combines FIO data with the user's history (wf is undefined when unavailable), mutating hist with newly seen materials.
export function buildSnapshot(
  user: string,
  now: Date,
  sites: Site[],
  prod: ProductionLine[],
  stor: StorageBlock[],
  wf: PlanetWorkforce[] | undefined,
  hist: History,
): Snapshot {
  const bases: Base[] = []
  const stamp = now.toISOString()
  for (const site of sites) {
    const id = site.PlanetIdentifier
    const h = (hist[id] ??= { outputs: {}, inputs: {}, lastOutput: '' })

    const active = new Set<string>()
    const inputs = new Set<string>()
    const siteLines: ProductionLine[] = []
    for (const line of prod) {
      if (line.SiteId !== site.SiteId && !(!line.SiteId && line.PlanetNaturalId === id)) continue
      siteLines.push(line)
      for (const o of line.Orders ?? []) {
        for (const i of o.Inputs ?? []) inputs.add(i.MaterialTicker)
        if (o.StartedEpochMs == null || o.IsHalted) continue
        for (const out of o.Outputs ?? []) active.add(out.MaterialTicker)
      }
    }
    for (const t of active) h.outputs[t] = stamp
    for (const t of inputs) h.inputs[t] = stamp
    if (active.size && !active.has(h.lastOutput)) h.lastOutput = sortedKeys(active)[0]

    let outs = sortedKeys(active)
    if (!outs.length && h.lastOutput) outs = [h.lastOutput]

    const storage: Record<string, number> = {}
    for (const blk of stor) {
      if (blk.Type !== 'STORE' || blk.AddressableId !== site.SiteId) continue
      for (const it of blk.StorageItems ?? []) storage[it.MaterialTicker] = (storage[it.MaterialTicker] ?? 0) + it.MaterialAmount
    }

    const st = lineStats(siteLines, now.getTime())
    const wfRates = workforceRates(wf, site.SiteId, id)
    bases.push({
      siteId: site.SiteId,
      planetId: id,
      planetName: site.PlanetName,
      system: systemOf(id),
      outputs: outs,
      inputs: sortedKeys(inputs),
      making: active.size > 0,
      produced: sortedKeys(h.outputs),
      storage,
      lines: st.lines,
      incoming: st.incoming,
      finishesAt: st.finishesAt,
      finishesCycleMs: st.finishesCycleMs,
      workforceBurn: burnDays(wfRates, storage),
      productionBurn: burnDays(st.productionRates, storage),
      workforceRates: wfRates,
      productionRates: st.productionRates,
    })
  }
  bases.sort((a, b) => (a.planetName < b.planetName ? -1 : a.planetName > b.planetName ? 1 : 0))
  return { user, lastPull: stamp, bases }
}
