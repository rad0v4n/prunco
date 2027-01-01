import { describe, expect, it } from 'vitest'
import { isDone, nextDue, nextOpen, splitContracts, toDayNumber } from './schedule'

const c = { startDate: '2026-01-01', delay: 1, every: 7 }
const day = (s: string) => toDayNumber(s)

describe('nextDue', () => {
  it('starts after the delay', () => {
    expect(nextDue(c, day('2026-01-01'))).toBe(day('2026-01-02'))
  })
  it('supports a negative delay as an offset into the cycle', () => {
    const n = { startDate: '2026-01-01', delay: -12, every: 14 }
    expect(nextDue(n, day('2026-01-01'))).toBe(day('2026-01-03'))
    expect(nextDue(n, day('2026-01-04'))).toBe(day('2026-01-17'))
  })
  it('renews every N days after the first occurrence', () => {
    expect(nextDue(c, day('2026-01-02'))).toBe(day('2026-01-02'))
    expect(nextDue(c, day('2026-01-03'))).toBe(day('2026-01-09'))
    expect(nextDue(c, day('2026-01-09'))).toBe(day('2026-01-09'))
    expect(nextDue(c, day('2026-03-01'))).toBe(day('2026-03-06'))
  })
})

describe('done for the current period', () => {
  const base = { id: 'a', side: 'sell' as const, amount: 1, ticker: 'GRN', price: 1, startDate: '2026-01-01', delay: 0, every: 7 }
  it('stays done until the next period starts, then lapses', () => {
    const done = { ...base, doneFor: day('2026-01-01') } // checked during the period 01-01..01-07
    expect(isDone(done, day('2026-01-07'))).toBe(true)
    expect(nextOpen(done, day('2026-01-07'))).toBe(day('2026-01-08'))
    expect(isDone(done, day('2026-01-08'))).toBe(false)
  })
  it('splits into active and done, each by next occurrence', () => {
    const a = { ...base, id: 'a', every: 3 }
    const b = { ...base, id: 'b', doneFor: day('2026-01-01') }
    const { active, done } = splitContracts([b, a], day('2026-01-02'))
    expect(active.map((x) => x.id)).toEqual(['a'])
    expect(done.map((x) => x.id)).toEqual(['b'])
  })
  it('a check made before the schedule starts covers the first occurrence', () => {
    const early = { ...base, delay: 3, doneFor: day('2026-01-04') }
    expect(isDone(early, day('2026-01-02'))).toBe(true)
    expect(nextOpen(early, day('2026-01-02'))).toBe(day('2026-01-04'))
  })
})
