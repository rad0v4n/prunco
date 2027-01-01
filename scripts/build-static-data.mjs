// Builds web/public/data/{materials,universe}.json from the public FIO API (no credentials needed).
// Run with: node scripts/build-static-data.mjs
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const FIO = 'https://rest.fnar.net'
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'web', 'public', 'data')

const systemOf = (planetNaturalId) => planetNaturalId.replace(/[a-z]+$/, '')
const byText = (key) => (a, b) => (a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0)

async function get(path) {
  const res = await fetch(FIO + path)
  if (!res.ok) throw new Error(`${path} returned ${res.status}`)
  return res.json()
}

export function buildMaterials(list) {
  const out = {}
  for (const m of [...list].sort(byText('Ticker'))) {
    out[m.Ticker] = { ticker: m.Ticker, name: m.Name, category: m.CategoryName, weight: m.Weight, volume: m.Volume }
  }
  return out
}

export function buildUniverse(stars, planets, stations) {
  const byId = new Map(stars.map((s) => [s.SystemId, s.NaturalId]))
  const cx = new Map(stations.map((s) => [s.SystemNaturalId, s.ComexCode]))
  const systems = [...stars].sort(byText('NaturalId')).map((s) => ({
    sid: s.SystemId,
    name: s.Name,
    id: s.NaturalId,
    type: s.Type,
    x: s.PositionX,
    y: s.PositionY,
    z: s.PositionZ,
    connections: (s.Connections ?? []).map((c) => byId.get(c.ConnectingId)).filter(Boolean).sort(),
    planets: [],
    ...(cx.has(s.NaturalId) ? { cx: cx.get(s.NaturalId) } : {}),
  }))
  const idx = new Map(systems.map((s, i) => [s.id, i]))
  for (const p of planets) {
    const i = idx.get(systemOf(p.PlanetNaturalId))
    if (i !== undefined) systems[i].planets.push({ id: p.PlanetNaturalId, name: p.PlanetName })
  }
  for (const s of systems) s.planets.sort(byText('id'))
  return { systems }
}

async function main() {
  const [materials, stars, planets, stations] = await Promise.all([
    get('/material/allmaterials'),
    get('/systemstars'),
    get('/planet/allplanets'),
    get('/exchange/station'),
  ])
  await mkdir(OUT, { recursive: true })
  await writeFile(join(OUT, 'materials.json'), JSON.stringify(buildMaterials(materials)) + '\n')
  await writeFile(join(OUT, 'universe.json'), JSON.stringify(buildUniverse(stars, planets, stations)) + '\n')
  console.log(`materials: ${materials.length}, systems: ${stars.length}, planets: ${planets.length}`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
