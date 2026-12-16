/**
 * Demo money helpers. The server stores poisha integers and formats totals;
 * these only keep the static demo strings consistent until the data layer
 * arrives.
 */
export function formatMoney(value) {
  return `$${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function formatMoneyWhole(value) {
  return `$${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
}

export function formatMoneyCompact(value) {
  if (value >= 1000) return `$${(value / 1000).toFixed(1)}k`
  return `$${value}`
}
