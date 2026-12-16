export const RESTAURANT_PROFILE = {
  name: 'FoodHub Bistro & Kitchen',
  phone: '+1 (555) 842-1900',
  email: 'hello@foodhubkitchen.com',
  hours: 'Mon – Sun: 10:00 AM – 11:00 PM',
  address: '742 Evergreen Terrace, Suite 100, Portland, OR',
}

export const TAX_SETTINGS = {
  tax: '8.0',
  service: '5.0',
}

export const ORDER_PREFERENCES = [
  {
    id: 'online-orders',
    title: 'Accept Online Delivery & Takeaway Orders',
    description: 'Allow customers to place orders from the public FoodHub storefront.',
    defaultChecked: true,
  },
  {
    id: 'kitchen-alerts',
    title: 'Kitchen Sound Alerts for New Orders',
    description: 'Play a chime in the admin dashboard when a new order arrives.',
    defaultChecked: true,
  },
  {
    id: 'stock-alerts',
    title: 'Low Stock Email Notifications',
    description: 'Notify managers when ingredient inventory drops below threshold.',
    defaultChecked: true,
  },
]
