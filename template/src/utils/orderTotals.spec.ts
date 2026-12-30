import { describe, it, expect } from 'vitest'
import { orderTotals } from './orderTotals'

describe('orderTotals', () => {
  it('reads rows without a type by position: subtotal, total, tax, then the rest', () => {
    const rows = [{ amount: 'sub' }, { amount: 'total' }, { amount: 'tax' }, { amount: 'ex' }, { amount: 'coupon' }]
    expect(orderTotals(rows as never)).toEqual({ subtotal: rows[0], total: rows[1], tax: rows[2] })
  })

  it('prefers type names, in any order', () => {
    const row = (name: string) => ({ type: { name } })
    const rows = [row('total_tax'), row('coupon_discount'), row('total_price'), row('subtotal')]
    expect(orderTotals(rows)).toEqual({ subtotal: rows[3], total: rows[2], tax: rows[0] })
    expect(orderTotals([row('subtotal')]).total).toBeUndefined()
  })
})
