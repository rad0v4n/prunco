import { describe, expect, it } from 'vitest'
import { ACTIVE_KEY, ensureProfiles, PROFILES_KEY, removeProfileData, scopedKey } from './profiles'

const fake = (init: Record<string, string> = {}) => {
  const m = new Map(Object.entries(init))
  return {
    m,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  }
}

describe('profiles', () => {
  it('moves data saved before profiles existed into the first profile', () => {
    const s = fake({ 'prun.profile': '{"user":"abc","key":"k"}', 'prun.contracts': '[1]', 'prun.view': '{"left":false,"right":true}' })
    ensureProfiles(s, () => 'p1')
    expect(JSON.parse(s.m.get(PROFILES_KEY)!)).toEqual([{ id: 'p1', user: 'abc', key: 'k' }])
    expect(s.m.get(ACTIVE_KEY)).toBe('"p1"')
    expect(s.m.get(scopedKey('p1', 'contracts'))).toBe('[1]')
    expect(s.m.has('prun.contracts') || s.m.has('prun.profile')).toBe(false)
  })
  it('creates an empty profile on a fresh install and repairs a bad active id', () => {
    const s = fake()
    ensureProfiles(s, () => 'p1')
    expect(JSON.parse(s.m.get(PROFILES_KEY)!)).toHaveLength(1)
    s.m.set(ACTIVE_KEY, '"gone"')
    ensureProfiles(s, () => 'p2')
    expect(s.m.get(ACTIVE_KEY)).toBe('"p1"')
  })
  it('removes the cached snapshot and history with the profile', () => {
    const s = fake({ [scopedKey('a', 'history')]: '{}', [scopedKey('a', 'snapshot')]: '{}' })
    removeProfileData(s, 'a')
    expect(s.m.size).toBe(0)
  })
  it('removes only the data of the given profile', () => {
    const s = fake({ [scopedKey('a', 'alerts')]: '[]', [scopedKey('b', 'alerts')]: '[]' })
    removeProfileData(s, 'a')
    expect([...s.m.keys()]).toEqual([scopedKey('b', 'alerts')])
  })
})
