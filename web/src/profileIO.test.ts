import { describe, expect, it } from 'vitest'
import { buildBundle, parseBundle } from './profileIO'
import type { Contract } from './types'

const contract: Contract = { id: '1', side: 'buy', amount: 5, ticker: 'GRN', price: 10, every: 7, delay: -2, startDate: '2026-01-01' }

describe('profile import/export', () => {
  it('round-trips and leaves the key out unless requested', () => {
    const b = buildBundle({ user: 'u', key: 'secret' }, { a: false }, [contract], [], false)
    expect(JSON.stringify(b)).not.toContain('secret')
    expect(parseBundle(JSON.stringify(b))).toEqual(b)
    expect(buildBundle({ user: 'u', key: 'secret' }, {}, [], [], true).profile.key).toBe('secret')
  })
  it('rejects malformed files', () => {
    expect(() => parseBundle('nope')).toThrow()
    expect(() => parseBundle(JSON.stringify({ version: 1, profile: { user: 'u' }, basesEnabled: {}, contracts: [{ id: 1 }], alerts: [] }))).toThrow('contracts')
  })
})
