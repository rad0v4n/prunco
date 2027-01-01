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
  it('round-trips panel, lease and view settings and accepts older files without them', () => {
    const extras = { basesPanel: { a: false }, basesLease: { b: true }, view: { left: false, right: true }, supplies: { workforceDays: 5, productionDays: 9, leases: true } }
    const b = buildBundle({ user: 'u', key: '' }, {}, [], [], false, extras)
    expect(parseBundle(JSON.stringify(b))).toMatchObject(extras)
    const history = { a: { outputs: { GRN: 't' }, inputs: {}, lastOutput: 'GRN' } }
    expect(parseBundle(JSON.stringify(buildBundle({ user: 'u', key: '' }, {}, [], [], false, { ...extras, history }))).history).toEqual(history)
    expect(() => parseBundle(JSON.stringify({ ...buildBundle({ user: 'u', key: '' }, {}, [], [], false), history: { a: 1 } }))).toThrow('history')
    const old = { version: 1, profile: { user: 'u' }, basesEnabled: {}, contracts: [], alerts: [] }
    expect(parseBundle(JSON.stringify(old)).view).toBeUndefined()
    expect(() => parseBundle(JSON.stringify({ ...old, view: { left: 1 } }))).toThrow('view')
  })
  it('accepts contracts with a counterparty and a done mark', () => {
    const c = { id: '1', side: 'buy' as const, amount: 1, ticker: 'GRN', price: 1, every: 7, delay: 0, startDate: '2026-01-01', who: 'Bob', doneFor: 20000 }
    expect(parseBundle(JSON.stringify(buildBundle({ user: 'u', key: '' }, {}, [c], [], false))).contracts[0]).toEqual(c)
    expect(() => parseBundle(JSON.stringify(buildBundle({ user: 'u', key: '' }, {}, [{ ...c, doneFor: 'x' as unknown as number }], [], false)))).toThrow('contracts')
  })
  it('rejects malformed files', () => {
    expect(() => parseBundle('nope')).toThrow()
    expect(() => parseBundle(JSON.stringify({ version: 1, profile: { user: 'u' }, basesEnabled: {}, contracts: [{ id: 1 }], alerts: [] }))).toThrow('contracts')
  })
})
