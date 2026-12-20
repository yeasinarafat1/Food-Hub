export const STOCK_STATUS_META = {
  ok: { label: 'In Stock', tone: 'success' },
  low: { label: 'Low Stock', tone: 'warning' },
  out: { label: 'Out of Stock', tone: 'error' },
}

export const STOCK_STATUS_FILTERS = [
  { value: '', label: 'All' },
  { value: 'low', label: 'Low Stock' },
  { value: 'out', label: 'Out of Stock' },
  { value: 'ok', label: 'In Stock' },
]

export const STOCK_ADJUST_MODES = [
  { value: 'add', label: 'Add (Restock)' },
  { value: 'deduct', label: 'Deduct (Used / Waste)' },
  { value: 'set', label: 'Set exact quantity' },
]

export const COMMON_UNITS = ['kg', 'g', 'L', 'ml', 'pcs', 'packs', 'bottles', 'boxes']

export function formatQuantity(quantity, unit) {
  const num = Number(quantity ?? 0)
  const formatted = Number.isInteger(num) ? String(num) : num.toFixed(2).replace(/\.?0+$/, '')
  return unit ? `${formatted} ${unit}` : formatted
}
