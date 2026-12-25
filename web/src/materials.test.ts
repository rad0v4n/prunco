import { describe, expect, it } from 'vitest'
import { resolveMaterial, searchMaterials } from './materials'
import type { Materials } from './types'

const mats = {
  GRN: { ticker: 'GRN', name: 'grains', category: 'agricultural products', weight: 1, volume: 1 },
  HCP: { ticker: 'HCP', name: 'highCarbGrains', category: 'agricultural products', weight: 1, volume: 1 },
} as Materials

describe('material search', () => {
  it('finds by ticker and by display name, ignoring case, spaces and hyphens', () => {
    expect(searchMaterials('grn', mats)[0].ticker).toBe('GRN')
    expect(searchMaterials('High-Carb Grains', mats).map((m) => m.ticker)).toEqual(['HCP'])
    expect(resolveMaterial('high carb grains', mats)).toBe('HCP')
    expect(resolveMaterial('nope', mats)).toBeUndefined()
  })
})
