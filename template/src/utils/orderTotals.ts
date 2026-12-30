interface PriceRow {
  type?: { name: string } | null
}

/**
 * The subtotal, total and tax rows of an order.
 *
 * Rows are matched by type name when they have one. The API often leaves it out,
 * and then its row order counts: subtotal, total, tax, then discounts.
 */
export function orderTotals<T extends PriceRow>(prices: T[]): { subtotal?: T; total?: T; tax?: T } {
  const named = (name: string) => prices.find(p => p.type?.name === name)
  const at = (i: number) => (prices.some(p => p.type?.name) ? undefined : prices[i])
  return {
    subtotal: named('total_ex_tax') ?? named('subtotal') ?? at(0),
    total: named('total_price') ?? at(1),
    tax: named('total_tax') ?? at(2),
  }
}
