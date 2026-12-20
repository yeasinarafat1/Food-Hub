import { Outlet } from 'react-router-dom'
import { CartProvider } from '../../hooks/CartProvider.jsx'
import { CustomerFooter } from './CustomerFooter.jsx'
import { CustomerNavbar } from './CustomerNavbar.jsx'

export function CustomerLayout() {
  return (
    <CartProvider>
      <div className="flex min-h-screen flex-col bg-surface">
        <a
          href="#customer-main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-base focus:bg-surface-container-lowest focus:px-4 focus:py-2 focus:text-label-lg focus:text-on-surface focus:ring-2 focus:ring-primary"
        >
          Skip to content
        </a>

        <div className="bg-primary px-4 py-2 text-center text-on-primary sm:px-6">
          <p className="font-label text-label-md tracking-wide">
            Open Daily 10:00 AM – 11:00 PM · Complimentary Delivery on Orders Over ৳35 · Weekend
            Tables Now Open
          </p>
        </div>

        <CustomerNavbar />

        <main id="customer-main" tabIndex={-1} className="flex-1 outline-none">
          <Outlet />
        </main>

        <CustomerFooter />
      </div>
    </CartProvider>
  )
}
