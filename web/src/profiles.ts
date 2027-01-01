import type { Profile } from './types'

export interface ProfileEntry extends Profile { id: string }

// Settings that belong to a single profile; everything else is shared by all of them.
export const SCOPED = ['basesEnabled', 'basesPanel', 'basesLease', 'view', 'contracts', 'alerts', 'mode', 'tool', 'supplies', 'currency', 'history', 'snapshot'] as const
export const scopedKey = (id: string, name: (typeof SCOPED)[number]) => `prun.p.${id}.${name}`

export const PROFILES_KEY = 'prun.profiles'
export const ACTIVE_KEY = 'prun.activeProfile'

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

const newId = () => crypto.randomUUID()
export const newProfile = (): ProfileEntry => ({ id: newId(), user: '', key: '' })
export const profileLabel = (p: Profile) => p.user.trim() || 'New profile'

function readList(s: Store): ProfileEntry[] {
  try {
    const v = JSON.parse(s.getItem(PROFILES_KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((p) => p && typeof p.id === 'string') : []
  } catch {
    return []
  }
}

// Makes sure at least one profile exists and one is active. Data saved before profiles existed
// (prun.profile, prun.contracts, ...) is moved into the first profile.
export function ensureProfiles(s: Store, makeId: () => string = newId): void {
  let list = readList(s)
  if (list.length === 0) {
    const id = makeId()
    let legacy: Profile = { user: '', key: '' }
    try {
      legacy = { ...legacy, ...JSON.parse(s.getItem('prun.profile') ?? '{}') }
    } catch { /* ignore broken legacy value */ }
    for (const name of SCOPED) {
      const v = s.getItem(`prun.${name}`)
      if (v !== null) s.setItem(scopedKey(id, name), v)
      s.removeItem(`prun.${name}`)
    }
    s.removeItem('prun.profile')
    list = [{ id, user: legacy.user, key: legacy.key }]
    s.setItem(PROFILES_KEY, JSON.stringify(list))
  }
  const active = s.getItem(ACTIVE_KEY)
  if (!active || !list.some((p) => `"${p.id}"` === active)) s.setItem(ACTIVE_KEY, JSON.stringify(list[0].id))
}

export function removeProfileData(s: Store, id: string): void {
  for (const name of SCOPED) s.removeItem(scopedKey(id, name))
}
