import { SHOP_CURRENCY } from '@/config'

// Currency-aware money formatting that mirrors the API's display_price style
// (e.g. "€ 1.234,56"). Pass any currency-like object (converted_retail_price /
// tax / cart currency all carry these fields); whatever it leaves out comes from
// the shop's currency.
export interface MoneyCurrency {
  symbol_icon?: string
  decimal_places?: number
  decimal_separator?: string
  thousand_separator?: string
}

/** How to write amounts in a currency we only have the ISO code of, e.g. "USD". */
export function currencyFormat(code: string): Required<MoneyCurrency> {
  const euro = code === 'EUR'
  const separators = { decimal_separator: euro ? ',' : '.', thousand_separator: euro ? '.' : ',' }
  try {
    const intl = new Intl.NumberFormat('en', { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol' })
    return {
      symbol_icon: intl.formatToParts(0).find(p => p.type === 'currency')!.value,
      decimal_places: intl.resolvedOptions().maximumFractionDigits!,
      ...separators,
    }
  } catch {
    return { symbol_icon: code, decimal_places: 2, ...separators } // not an ISO code
  }
}

/** The shop's own currency (VITE_CURRENCY). */
export const shopCurrency = currencyFormat(SHOP_CURRENCY)

const withoutEmpty = (currency?: MoneyCurrency | null) =>
  Object.fromEntries(Object.entries(currency ?? {}).filter(([, v]) => v != null)) as MoneyCurrency

export function formatMoney(amount: number, currency?: MoneyCurrency | null): string {
  const { symbol_icon: symbol, decimal_places: places, decimal_separator: dec, thousand_separator: thou } =
    { ...shopCurrency, ...withoutEmpty(currency) }
  const [intPart, frac] = Math.abs(amount).toFixed(places).split('.')
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, thou)
  const body = frac != null ? `${grouped}${dec}${frac}` : grouped
  return `${symbol} ${body}`
}

// A compare_price ("was"/RRP) price-like object, as returned alongside the
// selling price (use the currency-converted variant so it matches the displayed
// price). amount is a major-unit number.
export interface ComparePriceLike {
  amount: number
  currency?: MoneyCurrency | null
}

export interface DiscountDisplay {
  was: string         // formatted strike-through reference price, e.g. "€ 24,99"
  percentOff: number  // rounded whole-percent saving, e.g. 30
}

// Derives the strike-through + "% off" display from a compare_price, or null
// when no discount should be shown. A discount is shown ONLY when a compare
// price exists AND it is strictly greater than the selling price — guarding
// against a stale compare price that's ≤ what the customer actually pays.
// compare_price is a display reference only; it is never charged or totalled.
export function discountDisplay(
  sellingPrice: number,
  compare?: ComparePriceLike | null,
): DiscountDisplay | null {
  if (!compare || compare.amount <= sellingPrice) return null
  return {
    was: formatMoney(compare.amount, compare.currency),
    percentOff: Math.round(((compare.amount - sellingPrice) / compare.amount) * 100),
  }
}
