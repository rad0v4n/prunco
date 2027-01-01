import { describe, expect, it } from 'vitest'
import { balanceOf, currencyList, nextCurrency } from './currency'

describe('currency', () => {
  const snap = { ica: 100, currencies: { AIC: 7, ICA: 100, NCC: 3 } }
  it('lists ICA first and cycles through the others', () => {
    const list = currencyList(snap)
    expect(list).toEqual(['ICA', 'AIC', 'NCC'])
    expect(nextCurrency(list, 'ICA')).toBe('AIC')
    expect(nextCurrency(list, 'NCC')).toBe('ICA')
    expect(nextCurrency(list, 'gone')).toBe('ICA')
  })
  it('reads the balance of the chosen currency', () => {
    expect(balanceOf(snap, 'AIC')).toBe(7)
    expect(balanceOf({ ica: 5 }, 'ICA')).toBe(5)
    expect(balanceOf(snap, 'CIS')).toBeUndefined()
  })
})
