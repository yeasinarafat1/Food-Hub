export const KPIS = [
  {
    label: 'Total Revenue',
    value: '$28,750',
    icon: 'payments',
    trend: { direction: 'up', value: '+12.4%' },
    caption: 'vs last week',
  },
  {
    label: 'Orders',
    value: '142',
    icon: 'receipt_long',
    trend: { direction: 'up', value: '+8.1%' },
    caption: 'vs last week',
  },
  {
    id: 'uncompleted',
    label: 'Uncompleted Orders',
    value: '—',
    icon: 'pending_actions',
    caption: 'Pending, confirmed, preparing or ready',
  },
  {
    label: 'Total Customers',
    value: '820',
    icon: 'group',
    trend: { direction: 'up', value: '+4.6%' },
    caption: 'vs last week',
  },
]

export const REVENUE_SERIES = [
  { label: 'Mon', value: 3200 },
  { label: 'Tue', value: 4100 },
  { label: 'Wed', value: 3650 },
  { label: 'Thu', value: 5200 },
  { label: 'Fri', value: 6100 },
  { label: 'Sat', value: 4850 },
  { label: 'Sun', value: 6800 },
]

export const ORDER_STATUS = [
  { label: 'Completed', share: 37, barClassName: 'bg-success' },
  { label: 'Ready', share: 28, barClassName: 'bg-secondary' },
  { label: 'Preparing', share: 22, barClassName: 'bg-info' },
  { label: 'Pending', share: 13, barClassName: 'bg-warning' },
]

export const RECENT_ORDERS = [
  {
    id: '#ORD-1042',
    customer: 'Elena Rostova',
    type: 'Dine-in',
    items: 3,
    amount: '$64.50',
    status: 'Preparing',
    tone: 'warning',
    time: '2m ago',
  },
  {
    id: '#ORD-1041',
    customer: 'Marcus Lee',
    type: 'Delivery',
    items: 2,
    amount: '$38.00',
    status: 'Ready',
    tone: 'info',
    time: '8m ago',
  },
  {
    id: '#ORD-1040',
    customer: 'Ayesha Karim',
    type: 'Pickup',
    items: 5,
    amount: '$92.75',
    status: 'Completed',
    tone: 'success',
    time: '14m ago',
  },
  {
    id: '#ORD-1039',
    customer: 'Tom Becker',
    type: 'Dine-in',
    items: 1,
    amount: '$18.50',
    status: 'Pending',
    tone: 'neutral',
    time: '21m ago',
  },
  {
    id: '#ORD-1038',
    customer: 'Priya Nair',
    type: 'Delivery',
    items: 4,
    amount: '$71.20',
    status: 'Completed',
    tone: 'success',
    time: '35m ago',
  },
]

export const POPULAR_DISHES = [
  { name: 'Crispy Chicken Burger', orders: 48, share: 86 },
  { name: 'Wood-Fired Margherita', orders: 39, share: 71 },
  { name: '12oz Prime Ribeye Steak', orders: 27, share: 54 },
  { name: 'Seared Salmon Rice Bowl', orders: 21, share: 42 },
]

export const LOW_STOCK_ALERTS = [
  { name: 'Basmati Rice', left: '5 kg left', tone: 'warning' },
  { name: 'Fresh Basil', left: '1.2 kg left', tone: 'error' },
  { name: 'Heavy Cream', left: '3 L left', tone: 'warning' },
  { name: 'Sourdough Buns', left: '12 left', tone: 'info' },
]
