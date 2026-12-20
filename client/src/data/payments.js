export const PAYMENT_RANGE_OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
]

export const PAYMENT_RECORD_RANGE_OPTIONS = [
  { value: 'all', label: 'All time' },
  ...PAYMENT_RANGE_OPTIONS,
]

export const PAYMENT_PROVIDER_LABELS = {
  sslcommerz: 'SSLCommerz',
  cash: 'Cash',
  fake: 'Simulated',
}

export const PAYMENT_METHOD_LABELS = {
  card: 'Card',
  online: 'Online',
  cash: 'Cash',
}

export const PAYMENT_METHOD_BAR_CLASSES = {
  card: 'bg-primary',
  online: 'bg-secondary',
  cash: 'bg-muted',
}

export const PAYMENT_STATUS_LABELS = {
  paid: 'Paid',
  pending: 'Pending',
  refunded: 'Refunded',
}

export const PAYMENT_RECORD_STATUS_LABELS = {
  paid: 'Paid',
  pending: 'Pending',
  failed: 'Failed',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
}

export const TRANSACTION_STATUS_TONES = {
  paid: 'success',
  pending: 'warning',
  failed: 'error',
  cancelled: 'neutral',
  refunded: 'error',
}

export const EXPENSE_CATEGORY_OPTIONS = [
  { value: 'ingredients', label: 'Ingredients' },
  { value: 'utilities', label: 'Utilities' },
  { value: 'equipment', label: 'Equipment' },
  { value: 'payroll', label: 'Payroll' },
  { value: 'other', label: 'Other' },
]

export const EXPENSE_CATEGORY_LABELS = Object.fromEntries(
  EXPENSE_CATEGORY_OPTIONS.map((option) => [option.value, option.label]),
)
