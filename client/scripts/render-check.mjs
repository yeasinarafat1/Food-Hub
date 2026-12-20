import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer } from 'vite'

const ROUTES = [
  ['/admin/dashboard', ['Revenue Overview', 'Recent Orders', 'Order Status', 'Low Stock Alerts']],
  ['/admin/orders', ['Orders', 'Search orders', 'Loading orders']],
  ['/admin/menu', ['Food Menu', 'Loading menu', 'Add Food Item']],
  ['/admin/categories', ['Menu Categories', 'Loading categories']],
  ['/admin/stocks', ['Tracked Ingredients', 'Stock Levels', 'Add Stock']],
  ['/admin/tables', ['Dining Floor Plan', 'Loading floor plan', 'New Reservation']],
  ['/admin/customers', ['Customers', 'Loading customers', 'Search by name, email, or phone']],
  ['/admin/staff', ['Staff Management', 'Claire Bennett', 'Add Staff Member']],
  ['/admin/payments', ['Payment Transactions', 'Expense Records', 'Add Expense']],
  ['/admin/payment-records', ['Payment Records', 'All Payment Records', 'Collected (Paid)']],
  ['/admin/reports', ['Daily Revenue', 'Category Performance', 'Best-Selling Food Items']],
  ['/admin/users', ['User Management', 'Loading users']],
  ['/admin/settings', ['Restaurant Settings', 'Restaurant Profile', 'Notification Preferences']],
  ['/', ['Honest Ingredients', 'Explore Our Kitchen', 'Something Delicious Is Coming']],
  ['/menu', ['Our Seasonal Menu', 'Review Your Order', 'Sign in to place your order']],
  ['/my-orders', ['My Orders', 'Loading your orders', 'Live Kitchen Updates']],
  ['/profile', ['My Account', 'My Payments', 'Loading your payments']],
  ['/payment/result?status=success&order=ORD-1', ['Payment Confirmed', 'Track My Orders', 'ORD-1']],
  ['/reservations', ['Reserve a Dining Experience', 'Confirm Table Reservation', 'Booking as a guest']],
  ['/signin', ['Sign in to FoodHub', 'Continue with Google', 'Keep me signed in']],
  ['/signup', ['Create your account', 'Create Account', 'Terms of Service']],
  ['/no-such-page', ['Error 404', 'Floor Plan', 'Back to Home']],
]

const noop = async () => {}

function authValueFor(path) {
  const base = { accessToken: null, login: noop, register: noop, logout: noop }

  if (path.startsWith('/admin')) {
    return {
      ...base,
      status: 'authenticated',
      isAuthenticated: true,
      accessToken: 'ssr-admin-token',
      user: {
        id: 'ssr-admin',
        first_name: 'Daniel',
        last_name: 'Mercer',
        email: 'admin@foodhub.local',
        phone_number: '+15550001000',
        role: 'admin',
      },
    }
  }

  if (path === '/my-orders' || path === '/profile') {
    return {
      ...base,
      status: 'authenticated',
      isAuthenticated: true,
      accessToken: 'ssr-customer-token',
      user: {
        id: 'ssr-customer',
        first_name: 'Elena',
        last_name: 'Rostova',
        email: 'elena.rostova@mail.com',
        phone_number: '+15552348910',
        role: 'customer',
      },
    }
  }

  return { ...base, status: 'guest', isAuthenticated: false, user: null }
}

const vite = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
})

const originalError = console.error
let capturedMessages = []
console.error = (...args) => {
  capturedMessages.push(args.map((value) => String(value)).join(' '))
}

let failures = 0

try {
  const { AppRoutes } = await vite.ssrLoadModule('/src/app/router.jsx')
  const { AuthContext } = await vite.ssrLoadModule('/src/hooks/useAuth.js')

  for (const [path, expected] of ROUTES) {
    capturedMessages = []

    let html = ''
    try {
      html = renderToString(
        createElement(
          MemoryRouter,
          { initialEntries: [path] },
          createElement(
            AuthContext.Provider,
            { value: authValueFor(path) },
            createElement(AppRoutes),
          ),
        ),
      )
    } catch (error) {
      failures += 1
      originalError(`FAIL ${path}: render threw ${error.message}`)
      continue
    }

    const missing = expected.filter((text) => !html.includes(text))

    if (missing.length > 0 || capturedMessages.length > 0) {
      failures += 1
      originalError(
        `FAIL ${path}: ${[
          missing.length > 0 ? `missing ${missing.join(', ')}` : null,
          ...capturedMessages,
        ]
          .filter(Boolean)
          .join(' | ')}`,
      )
    } else {
      console.log(`ok   ${path}`)
    }
  }
} finally {
  console.error = originalError
  await vite.close()
}

if (failures > 0) {
  console.error(`${failures} route(s) failed to render`)
  process.exit(1)
}

console.log(`${ROUTES.length} routes rendered`)
