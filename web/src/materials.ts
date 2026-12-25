import type { Material, Materials } from './types'

export const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

// FIO names are camelCase identifiers ("highCarbGrains").
export const displayName = (m: Material) =>
  m.name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/^./, (ch) => ch.toUpperCase())

// Matches ticker or name, ignoring case, spaces and hyphens ("GRN", "high carb grains", "High-Carb Grains").
export function searchMaterials(query: string, materials: Materials, limit = 12): Material[] {
  const q = norm(query)
  const all = Object.values(materials)
  if (!q) return all.sort((a, b) => a.ticker.localeCompare(b.ticker)).slice(0, limit)
  const rank = (m: Material) => {
    const t = norm(m.ticker)
    const n = norm(m.name)
    if (t === q) return 0
    if (t.startsWith(q)) return 1
    if (n.startsWith(q)) return 2
    if (n.includes(q)) return 3
    if (t.includes(q)) return 4
    return -1
  }
  return all
    .map((m) => [m, rank(m)] as const)
    .filter(([, r]) => r >= 0)
    .sort((a, b) => a[1] - b[1] || a[0].ticker.localeCompare(b[0].ticker))
    .slice(0, limit)
    .map(([m]) => m)
}

// Resolves free text to a valid ticker: exact ticker, exact name, or a single search hit.
export function resolveMaterial(text: string, materials: Materials): string | undefined {
  const upper = text.trim().toUpperCase()
  if (materials[upper]) return upper
  const n = norm(text)
  if (!n) return undefined
  const exact = Object.values(materials).find((m) => norm(m.name) === n)
  if (exact) return exact.ticker
  const hits = searchMaterials(text, materials, 2)
  return hits.length === 1 ? hits[0].ticker : undefined
}
