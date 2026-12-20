/**
 * Dashboard KPI widget metadata. Every value is loaded from
 * `GET /api/v1/orders/stats`.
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
