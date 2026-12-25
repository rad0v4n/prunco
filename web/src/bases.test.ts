import { describe, expect, it } from 'vitest'
import { burnLevel, nextFinish, endsBeforeMidnight, flagOn, formatBurn, formatFinish, isLease, sortByBurn, toggleAll } from './bases'
import type { Base } from './types'

const base = (id: string, burn?: number) =>
  ({ planetId: id, planetName: id, workforceBurn: burn === undefined ? undefined : { days: burn, ticker: 'RAT' } }) as unknown as Base

describe('bases helpers', () => {
  it('has sensible defaults for missing flags', () => {
    expect(flagOn({}, 'a')).toBe(true)
    expect(flagOn({ a: false }, 'a')).toBe(false)
    expect(isLease({}, 'a')).toBe(false)
    expect(isLease({ a: true }, 'a')).toBe(true)
  })
  it('toggles all on when any is off, otherwise all off', () => {
    const bs = [base('a'), base('b')]
    expect(toggleAll(bs, { a: false })).toEqual({ a: true, b: true })
    expect(toggleAll(bs, {})).toEqual({ a: false, b: false })
  })
  it('formats burn and finish times', () => {
    expect(formatBurn(undefined)).toBe('–')
    expect(formatBurn({ days: 2.34, ticker: 'RAT' })).toBe('2.3 d')
    expect(formatFinish(undefined, 0)).toBe('idle')
    expect(formatFinish(1000, 2000)).toBe('done')
    expect(formatFinish(3 * 3_600_000, 0)).toBe('3h')
    expect(formatFinish(50 * 3_600_000, 0)).toBe('2d 2h')
  })
  it('sorts lowest burn first with unknown last', () => {
    expect(sortByBurn([base('x'), base('b', 5), base('a', 1)]).map((b) => b.planetId)).toEqual(['a', 'b', 'x'])
  })
  it('detects finishing before local midnight', () => {
    const now = new Date(2026, 0, 1, 12).getTime()
    expect(endsBeforeMidnight(new Date(2026, 0, 1, 23).getTime(), now)).toBe(true)
    expect(endsBeforeMidnight(new Date(2026, 0, 2, 1).getTime(), now)).toBe(false)
    expect(endsBeforeMidnight(undefined, now)).toBe(false)
  })
  it('classifies burn levels', () => {
    expect(burnLevel({ days: 3 })).toBe('low')
    expect(burnLevel({ days: 3.1 })).toBe('warn')
    expect(burnLevel({ days: 7 })).toBe('warn')
    expect(burnLevel({ days: 7.1 })).toBe('')
    expect(burnLevel(undefined)).toBe('')
  })
  it('rolls repeating orders forward to their next completion', () => {
    expect(nextFinish(1000, 300, 1700)).toBe(1900)
    expect(nextFinish(1000, undefined, 1700)).toBe(1000)
    expect(nextFinish(2000, 300, 1700)).toBe(2000)
  })
})
