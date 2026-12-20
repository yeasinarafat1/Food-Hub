/**
 * Money helpers. The server stores integer poisha (1 BDT = 100 poisha) and the
 * UI displays Bangladeshi Taka (৳) amounts.
 */
export function formatMoney(value) {
  return `৳${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function formatMoneyWhole(value) {
  return `৳${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
}

export function formatMoneyCompact(value) {
  if (value >= 1000) return `৳${(value / 1000).toFixed(1)}k`
  return `৳${value}`
}

/** Server money is integer poisha; the UI displays BDT (৳) amounts. */
export function poishaToAmount(poisha) {
  if (poisha === null || poisha === undefined) return null
  return poisha / 100
}

export function amountToPoisha(amount) {
  return Math.round(Number(amount) * 100)
}

export function formatPoisha(poisha) {
  return formatMoney((poisha ?? 0) / 100)
}

export function formatShortDate(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}
