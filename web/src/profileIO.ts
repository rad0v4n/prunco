import type { History } from './fio/snapshot'
import type { ViewState } from './bases'
import type { SupplySettings } from './supplies'
import type { Alert, Contract } from './types'

export interface Bundle {
  version: 1
  profile: { user: string; key?: string }
  basesEnabled: Record<string, boolean>
  // Added later, so files exported by older versions don't have them.
  basesPanel?: Record<string, boolean>
  basesLease?: Record<string, boolean>
  view?: ViewState
  supplies?: SupplySettings
  history?: History // what each base has produced so far
  contracts: Contract[]
  alerts: Alert[]
}

export interface Extras { basesPanel: Record<string, boolean>; basesLease: Record<string, boolean>; view: ViewState; supplies: SupplySettings; history?: History }

export function buildBundle(
  profile: { user: string; key: string },
  basesEnabled: Record<string, boolean>,
  contracts: Contract[],
  alerts: Alert[],
  includeKey: boolean,
  extras?: Extras,
): Bundle {
  return {
    version: 1,
    profile: includeKey ? { user: profile.user, key: profile.key } : { user: profile.user },
    basesEnabled,
    ...extras,
    contracts,
    alerts,
  }
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown) => typeof v === 'string'
const isNum = (v: unknown) => typeof v === 'number' && Number.isFinite(v)
const validFlags = (v: unknown) => isObj(v) && Object.values(v).every((x) => typeof x === 'boolean')
const optStr = (v: unknown) => v === undefined || isStr(v)

function validContract(c: unknown) {
  return (
    isObj(c) && isStr(c.id) && (c.side === 'buy' || c.side === 'sell') && isNum(c.amount) && isStr(c.ticker) &&
    isNum(c.price) && isNum(c.every) && isNum(c.delay) && isStr(c.startDate) && optStr(c.from) && optStr(c.to) && optStr(c.who) && (c.doneFor === undefined || isNum(c.doneFor))
  )
}

function validAlert(a: unknown) {
  return isObj(a) && isStr(a.id) && isStr(a.ticker) && isStr(a.base) && ['eq', 'lt', 'gt'].includes(a.op as string) && isNum(a.amount)
}

export function parseBundle(text: string): Bundle {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('Not a valid JSON file')
  }
  if (!isObj(raw) || raw.version !== 1) throw new Error('Not a Prunco profile file')
  const { profile, basesEnabled, contracts, alerts } = raw
  if (!isObj(profile) || !isStr(profile.user) || !optStr(profile.key)) throw new Error('Invalid profile section')
  if (!validFlags(basesEnabled)) throw new Error('Invalid bases section')
  const { basesPanel, basesLease, view } = raw
  if (basesPanel !== undefined && !validFlags(basesPanel)) throw new Error('Invalid left panel section')
  if (basesLease !== undefined && !validFlags(basesLease)) throw new Error('Invalid lease section')
  if (view !== undefined && !(isObj(view) && typeof view.left === 'boolean' && typeof view.right === 'boolean')) throw new Error('Invalid view section')
  const { history } = raw
  if (history !== undefined && !(isObj(history) && Object.values(history).every((h) => isObj(h) && isObj(h.outputs) && isObj(h.inputs) && isStr(h.lastOutput)))) throw new Error('Invalid history section')
  const { supplies } = raw
  if (supplies !== undefined && !(isObj(supplies) && isNum(supplies.workforceDays) && isNum(supplies.productionDays) && typeof supplies.leases === 'boolean' && (supplies.hideWorkforce === undefined || typeof supplies.hideWorkforce === 'boolean') && (supplies.hideProduction === undefined || typeof supplies.hideProduction === 'boolean') && (supplies.currency === undefined || isStr(supplies.currency)) && (supplies.off === undefined || (Array.isArray(supplies.off) && supplies.off.every(isStr))))) throw new Error('Invalid supplies section')
  if (!Array.isArray(contracts) || !contracts.every(validContract)) throw new Error('Invalid contracts section')
  if (!Array.isArray(alerts) || !alerts.every(validAlert)) throw new Error('Invalid alerts section')
  return raw as unknown as Bundle
}
