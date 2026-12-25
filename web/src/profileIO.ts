import type { Alert, Contract } from './types'

export interface Bundle {
  version: 1
  profile: { user: string; key?: string }
  basesEnabled: Record<string, boolean>
  contracts: Contract[]
  alerts: Alert[]
}

export function buildBundle(
  profile: { user: string; key: string },
  basesEnabled: Record<string, boolean>,
  contracts: Contract[],
  alerts: Alert[],
  includeKey: boolean,
): Bundle {
  return {
    version: 1,
    profile: includeKey ? { user: profile.user, key: profile.key } : { user: profile.user },
    basesEnabled,
    contracts,
    alerts,
  }
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown) => typeof v === 'string'
const isNum = (v: unknown) => typeof v === 'number' && Number.isFinite(v)
const optStr = (v: unknown) => v === undefined || isStr(v)

function validContract(c: unknown) {
  return (
    isObj(c) && isStr(c.id) && (c.side === 'buy' || c.side === 'sell') && isNum(c.amount) && isStr(c.ticker) &&
    isNum(c.price) && isNum(c.every) && isNum(c.delay) && isStr(c.startDate) && optStr(c.from) && optStr(c.to)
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
  if (!isObj(raw) || raw.version !== 1) throw new Error('Not a PrUn Companion profile file')
  const { profile, basesEnabled, contracts, alerts } = raw
  if (!isObj(profile) || !isStr(profile.user) || !optStr(profile.key)) throw new Error('Invalid profile section')
  if (!isObj(basesEnabled) || !Object.values(basesEnabled).every((v) => typeof v === 'boolean')) throw new Error('Invalid bases section')
  if (!Array.isArray(contracts) || !contracts.every(validContract)) throw new Error('Invalid contracts section')
  if (!Array.isArray(alerts) || !alerts.every(validAlert)) throw new Error('Invalid alerts section')
  return raw as unknown as Bundle
}
