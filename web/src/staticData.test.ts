import { describe, expect, it } from 'vitest'
// @ts-expect-error plain ES module script without types
import { buildMaterials, buildUniverse } from '../../scripts/build-static-data.mjs'
import materials from '../public/data/materials.json'
import universe from '../public/data/universe.json'
import type { Materials, Universe } from './types'

describe('build-static-data', () => {
  it('maps FIO systems, connections, planets and exchanges in a stable order', () => {
    const star = (SystemId: string, NaturalId: string, links: string[]) => ({ SystemId, Name: NaturalId, NaturalId, Type: 'K', PositionX: 1, PositionY: 2, PositionZ: 3, Connections: links.map((ConnectingId) => ({ ConnectingId })) })
    const u = buildUniverse(
      [star('2', 'OT-580', ['1', 'zz']), star('1', 'AW-006', [])],
      [{ PlanetNaturalId: 'OT-580c', PlanetName: 'C' }, { PlanetNaturalId: 'OT-580a', PlanetName: 'A' }, { PlanetNaturalId: 'XX-000a', PlanetName: 'lost' }],
      [{ SystemNaturalId: 'OT-580', ComexCode: 'NC1' }],
    )
    expect(u.systems.map((s: { id: string }) => s.id)).toEqual(['AW-006', 'OT-580'])
    expect(u.systems[1]).toMatchObject({ connections: ['AW-006'], cx: 'NC1', planets: [{ id: 'OT-580a', name: 'A' }, { id: 'OT-580c', name: 'C' }] })
    expect('cx' in u.systems[0]).toBe(false)
  })
  it('keys materials by ticker', () => {
    expect(buildMaterials([{ Ticker: 'GRN', Name: 'Grains', CategoryName: 'agricultural products', Weight: 1, Volume: 2 }]).GRN).toEqual({ ticker: 'GRN', name: 'Grains', category: 'agricultural products', weight: 1, volume: 2 })
  })
})

describe('committed static data', () => {
  it('has materials and systems with planets and CX markers', () => {
    expect(Object.keys(materials as Materials).length).toBeGreaterThan(100)
    const u = universe as Universe
    expect(u.systems.length).toBeGreaterThan(100)
    expect(u.systems.some((s) => s.cx)).toBe(true)
    expect(u.systems.some((s) => s.planets.length > 0)).toBe(true)
  })
})
