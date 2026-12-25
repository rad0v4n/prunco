import { describe, expect, it } from 'vitest'
import { nextDue, toDayNumber } from './schedule'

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
