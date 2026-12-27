import type { Materials, Price, Profile, Snapshot, Universe } from './types'

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, init)
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`)
  return body as T
}

const auth = (p: Profile) => ({ 'X-FIO-User': p.user, 'X-FIO-Key': p.key })

export const getUniverse = () => req<Universe>('/api/universe')
export const getMaterials = () => req<Materials>('/api/materials')
export const syncNow = (p: Profile) => req<Snapshot>('/api/sync', { method: 'POST', headers: auth(p) })
export const getSnapshot = (p: Profile) => req<Snapshot>('/api/snapshot', { headers: auth(p) })
export const getPrices = (cx: string) => req<Record<string, Price>>(`/api/prices?cx=${encodeURIComponent(cx)}`)
