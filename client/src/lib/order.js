export const ORDER_TYPE_LABELS = {
  'dine-in': 'Dine-In',
  delivery: 'Delivery',
}

export const ORDER_STATUS_META = {
  pending: { label: 'Pending', tone: 'warning' },
  confirmed: { label: 'Confirmed', tone: 'info' },
  preparing: { label: 'Preparing', tone: 'primary' },
  ready: { label: 'Ready', tone: 'success' },
  completed: { label: 'Completed', tone: 'neutral' },
  cancelled: { label: 'Cancelled', tone: 'error' },
}

export const PAYMENT_STATUS_META = {
  pending: { label: 'Pending', tone: 'warning' },
  paid: { label: 'Paid', tone: 'success' },
  refunded: { label: 'Refunded', tone: 'info' },
}

export const PAYMENT_METHOD_LABELS = {
  card: 'Card',
  online: 'Online',
  cash: 'Cash',
}

export const ORDER_STATUS_FILTERS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'preparing', label: 'Preparing' },
  { value: 'ready', label: 'Ready' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
]

export const ORDER_STATUS_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['completed'],
  completed: [],
  cancelled: [],
}

export const ORDER_ACTION_LABELS = {
  confirmed: 'Confirm Order',
  preparing: 'Start Preparing',
  ready: 'Mark Ready',
  completed: 'Complete Order',
  cancelled: 'Cancel Order',
}

export const FAKE_CARD_HINT =
  'Fake payment processor — use 4242 4242 4242 4242 to succeed or 4000 0000 0000 0002 to simulate a decline.'

export function formatOrderDateTime(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  return `${date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })} · ${date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`
}

export function orderItemCount(order) {
  return (order?.items ?? []).reduce((sum, item) => sum + item.quantity, 0)
}

export function orderSummary(order) {
  return (order?.items ?? [])
    .map((item) => `${item.quantity}x ${item.name}`)
    .join(', ')
}

export function formatCardNumberInput(value) {
  const digits = value.replace(/\D/g, '').slice(0, 19)
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ')
}

export function formatExpiryInput(value) {
  const digits = value.replace(/\D/g, '').slice(0, 4)
  if (digits.length <= 2) return digits
  return `${digits.slice(0, 2)}/${digits.slice(2)}`
}
