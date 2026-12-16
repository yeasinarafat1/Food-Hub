export const PAYMENT_SUMMARY = {
  revenue: 28750,
  expenses: 9420,
  methods: [
    { label: 'Card', share: 58, barClassName: 'bg-primary' },
    { label: 'Online', share: 27, barClassName: 'bg-secondary' },
    { label: 'Cash', share: 15, barClassName: 'bg-muted' },
  ],
}

export const TRANSACTIONS = [
  { id: '#TXN-8841', method: 'Card', amount: 36.72, status: 'Paid' },
  { id: '#TXN-8840', method: 'Online', amount: 33.48, status: 'Paid' },
  { id: '#TXN-8839', method: 'Cash', amount: 16.2, status: 'Paid' },
  { id: '#TXN-8838', method: 'Card', amount: 44.82, status: 'Pending' },
  { id: '#TXN-8837', method: 'Online', amount: 71.2, status: 'Paid' },
]

export const TRANSACTION_STATUS_TONES = {
  Paid: 'success',
  Pending: 'warning',
  Refunded: 'error',
}

export const EXPENSES = [
  { id: 1, title: 'Organic Produce & Greens', category: 'Ingredients', date: 'Today', amount: 640 },
  { id: 2, title: 'Prime Beef & Poultry Supply', category: 'Ingredients', date: 'Yesterday', amount: 1280 },
  { id: 3, title: 'Kitchen Electricity & Gas', category: 'Utilities', date: 'Dec 12', amount: 495.5 },
  { id: 4, title: 'Espresso Machine Servicing', category: 'Equipment', date: 'Dec 10', amount: 220 },
]

export const EXPENSE_CATEGORIES = ['Ingredients', 'Utilities', 'Equipment', 'Payroll']
