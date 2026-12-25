import type { Universe } from './types'

export interface Loc { id: string; label: string; kind: 'system' | 'planet' }

export const systemOfLoc = (id: string) => id.replace(/[a-z]+$/, '')

export function buildLocations(u: Universe | null): Loc[] {
  if (!u) return []
  const out: Loc[] = []
  for (const s of u.systems) {
    out.push({ id: s.id, label: s.name === s.id ? s.id : `${s.name} (${s.id})`, kind: 'system' })
    for (const p of s.planets) {
      out.push({ id: p.id, label: p.name === p.id ? p.id : `${p.name} (${p.id})`, kind: 'planet' })
    }
  }
  return out
}

// Accepts a natural id, a system/planet name or a label and returns the natural id.
export function resolveLoc(text: string, locs: Loc[]): string | undefined {
  const t = text.trim().toLowerCase()
  if (!t) return undefined
  return (
    locs.find((l) => l.id.toLowerCase() === t)?.id ??
    locs.find((l) => l.label.toLowerCase() === t)?.id ??
    locs.find((l) => l.label.toLowerCase().startsWith(t + ' ('))?.id
  )
}
