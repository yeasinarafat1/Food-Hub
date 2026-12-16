import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer } from 'vite'

const ROUTES = [
  ['/admin/dashboard', ['Revenue Overview', 'Recent Orders', 'Order Status', 'Low Stock Alerts']],
  ['/admin/orders', ['Orders', 'Search by order ID', 'All', 'View']],
  ['/admin/menu', ['Food Menu', 'Crispy Chicken Burger', 'Add Food Item']],
  ['/admin/categories', ['Menu Categories', 'Burgers', 'Active']],
  ['/admin/tables', ['Dining Floor Plan', 'Upcoming Reservations', 'Available']],
  ['/admin/customers', ['Customers', 'Elena Rostova', 'View Profile']],
  ['/admin/staff', ['Staff Management', 'Claire Bennett', 'Add Staff Member']],
  ['/admin/payments', ['Payment Transactions', 'Expense Records', 'Add Expense']],
  ['/admin/reports', ['Daily Revenue', 'Category Performance', 'Best-Selling Food Items']],
  ['/admin/settings', ['Restaurant Settings', 'Restaurant Profile', 'Notification Preferences']],
  ['/', ['Honest Ingredients', 'Explore Our Kitchen', 'Something Delicious Is Coming']],
  ['/menu', ['Our Seasonal Menu', 'Review Your Order', 'Place Order Now']],
  ['/my-orders', ['My Orders', 'Past Order History', 'Reserve a Dining Experience']],
  ['/signin', ['Sign in to FoodHub', 'Continue with Google', 'Keep me signed in']],
  ['/signup', ['Create your account', 'Create Account', 'Terms of Service']],
  ['/no-such-page', ['Error 404', 'Floor Plan', 'Back to Home']],
]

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
  const { AuthProvider } = await vite.ssrLoadModule('/src/hooks/AuthProvider.jsx')

  for (const [path, expected] of ROUTES) {
    capturedMessages = []

    let html = ''
    try {
      html = renderToString(
        createElement(
          MemoryRouter,
          { initialEntries: [path] },
          createElement(AuthProvider, null, createElement(AppRoutes)),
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
