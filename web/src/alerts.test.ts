import { describe, expect, it } from 'vitest'
import { isTriggered, outputTotals } from './alerts'
import type { Alert, Base } from './types'

const base = { planetId: 'VH-331a', storage: { GRN: 2000 } } as unknown as Base
const alert = (op: Alert['op'], amount: number): Alert => ({ id: '1', ticker: 'GRN', base: 'VH-331a', op, amount })

describe('isTriggered', () => {
  it('compares storage with the operator', () => {
    expect(isTriggered(alert('eq', 2000), [base])).toBe(true)
    expect(isTriggered(alert('gt', 2000), [base])).toBe(false)
    expect(isTriggered(alert('gt', 1999), [base])).toBe(true)
    expect(isTriggered(alert('lt', 2001), [base])).toBe(true)
  })
  it('treats missing material as zero', () => {
    expect(isTriggered({ ...alert('lt', 1), ticker: 'H2O' }, [base])).toBe(true)
  })
})

describe('outputTotals', () => {
  it('sums stock of output materials across bases', () => {
    const a = { outputs: ['GRN'], storage: { GRN: 10, BTS: 5 } } as unknown as Base
    const b = { outputs: ['GRN', 'BTS'], storage: { GRN: 5 }, incoming: { GRN: { amount: 452 } } } as unknown as Base
    expect(outputTotals([a, b])).toEqual([{ ticker: 'BTS', amount: 0, incoming: 0 }, { ticker: 'GRN', amount: 15, incoming: 452 }])
  })
})
