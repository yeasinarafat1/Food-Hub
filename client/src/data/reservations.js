/**
 * Demo order tracking and reservation content for the customer account page.
 * Reorder lines point at `data/menu.js` ids so they can go back into the bag.
 */
export const ACTIVE_ORDER = {
  id: '#ORD-1001',
  type: 'Dine-In',
  table: 'Table 04',
  summary: '2x Crispy Chicken Burger, 1x Sea Salt Fries',
  status: 'Preparing in Kitchen',
  steps: [
    { label: 'Order Placed', meta: '7:12 PM', icon: 'receipt_long', state: 'done' },
    { label: 'Confirmed', meta: '7:13 PM', icon: 'task_alt', state: 'done' },
    { label: 'Preparing', meta: 'In progress', icon: 'restaurant', state: 'current' },
    { label: 'Ready', meta: 'Est. 7:28 PM', icon: 'takeout_dining', state: 'pending' },
  ],
}

export const PAST_ORDERS = [
  {
    id: '#ORD-0942',
    date: 'Dec 10, 2026',
    summary: '1x 12oz Prime Ribeye Steak, 1x Chocolate Lava Cake',
    total: 44.82,
    items: [
      { id: 3, qty: 1 },
      { id: 8, qty: 1 },
    ],
  },
  {
    id: '#ORD-0891',
    date: 'Dec 02, 2026',
    summary: '2x Wood-Fired Margherita, 2x Iced Matcha Latte',
    total: 48.6,
    items: [
      { id: 2, qty: 2 },
      { id: 7, qty: 2 },
    ],
  },
]

export const GUEST_OPTIONS = ['2 Guests', '4 Guests', '6 Guests', '8+ Guests (Private Alcove)']
