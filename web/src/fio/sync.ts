import { scopedKey } from '../profiles'
import type { Profile, Snapshot } from '../types'
import { fio } from './client'
import { buildSnapshot, currencyBalances, icaBalance, type History } from './snapshot'

type Store = Pick<Storage, 'getItem' | 'setItem'>

function read<T>(s: Store, key: string, fallback: T): T {
  try {
    const raw = s.getItem(key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

export const loadSnapshot = (s: Store, id: string) => read<Snapshot | null>(s, scopedKey(id, 'snapshot'), null)
export const loadHistory = (s: Store, id: string) => read<History>(s, scopedKey(id, 'history'), {})

// Pulls the user's data from FIO, updates the base history and stores both in the browser.
export async function syncNow(p: Profile & { id: string }, s: Store = localStorage): Promise<Snapshot> {
  const user = p.user.trim()
  const key = p.key.trim()
  if (!user || !key) throw new Error('Username and FIO key required')
  const [sites, prod, stor] = await Promise.all([fio.sites(user, key), fio.production(user, key), fio.storage(user, key)])
  // The balance and workforce are optional: a failure there must not break the rest of the sync.
  const [liquid, wf] = await Promise.all([fio.liquid(user, key).catch(() => []), fio.workforce(user, key).catch(() => undefined)])

  const hist = loadHistory(s, p.id)
  const snap = buildSnapshot(user, new Date(), sites, prod, stor, wf, hist)
  snap.ica = icaBalance(liquid)
  snap.currencies = currencyBalances(liquid)
  s.setItem(scopedKey(p.id, 'history'), JSON.stringify(hist))
  s.setItem(scopedKey(p.id, 'snapshot'), JSON.stringify(snap))
  return snap
}
