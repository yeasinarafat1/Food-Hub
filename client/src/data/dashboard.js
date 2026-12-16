/**
 * Dashboard widget metadata. Every value is loaded from
 * `GET /api/v1/orders/stats`; only the low-stock card is still demo content
 * because the app has no inventory data yet.
 */
export const KPIS = [
  {
    id: 'revenue',
    label: 'Total Revenue',
    icon: 'payments',
    caption: 'Paid orders in range',
  },
  {
    id: 'orders',
    label: 'Orders',
    icon: 'receipt_long',
    caption: 'Orders in range',
  },
  {
    id: 'uncompleted',
    label: 'Uncompleted Orders',
    icon: 'pending_actions',
    caption: 'Pending, confirmed, preparing or ready',
  },
  {
    id: 'customers',
    label: 'Total Customers',
    icon: 'group',
    caption: 'Customers who ordered in range',
  },
]

export const LOW_STOCK_ALERTS = [
  { name: 'Basmati Rice', left: '5 kg left', tone: 'warning' },
  { name: 'Fresh Basil', left: '1.2 kg left', tone: 'error' },
  { name: 'Heavy Cream', left: '3 L left', tone: 'warning' },
  { name: 'Sourdough Buns', left: '12 left', tone: 'info' },
]
