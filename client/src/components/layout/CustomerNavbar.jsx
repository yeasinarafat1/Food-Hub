import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useCart } from '../../hooks/useCart.js'
import { cn } from '../../lib/cn.js'
import { BadgeNumeric } from '../ui/Badge.jsx'
import { Brand } from '../ui/Brand.jsx'
import { Icon } from '../ui/Icon.jsx'

const LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/menu', label: 'Our Menu' },
  // Section anchors use plain links so only real pages get the active style.
  { to: '/#experience', label: 'About Us', anchor: true },
  { to: '/my-orders#reservations', label: 'Reservations', anchor: true },
  { to: '/#footer', label: 'Contact', anchor: true },
]

const MOBILE_LINKS = [
  ...LINKS,
  { to: '/my-orders', label: 'My Orders & Account' },
  { to: '/signin', label: 'Sign in' },
]

export function CustomerNavbar() {
  const [open, setOpen] = useState(false)
  const { count } = useCart()

  return (
    <header className="sticky top-0 z-30 border-b border-outline bg-surface-container-lowest">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 py-3 sm:gap-6 sm:px-6">
        <Brand subtitle="Craft Kitchen" />

        <nav aria-label="Customer Navigation" className="hidden items-center gap-7 lg:flex">
          {LINKS.map((link) =>
            link.anchor ? (
              <Link
                key={link.to}
                to={link.to}
                className="rounded-base font-label text-label-lg text-on-surface-variant transition-colors motion-state hover:text-on-surface focus-visible:ring-2 focus-visible:ring-primary"
              >
                {link.label}
              </Link>
            ) : (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  cn(
                    'rounded-base font-label text-label-lg transition-colors motion-state focus-visible:ring-2 focus-visible:ring-primary',
                    isActive ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface',
                  )
                }
              >
                {link.label}
              </NavLink>
            ),
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <NavLink
            to="/my-orders"
            className="hidden h-10 items-center gap-1.5 rounded-base px-3 font-label text-label-lg text-on-surface-variant transition-colors motion-state hover:bg-surface-container-low hover:text-on-surface focus-visible:ring-2 focus-visible:ring-primary sm:inline-flex"
          >
            <Icon name="person" size={18} />
            Account
          </NavLink>

          <Link
            to="/menu#checkout"
            aria-label={`Shopping cart, ${count} ${count === 1 ? 'item' : 'items'}`}
            className="relative inline-flex size-10 items-center justify-center rounded-base border border-outline bg-surface-container-lowest text-on-surface transition-colors motion-state hover:bg-surface-container-low focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Icon name="shopping_cart" size={20} />
            {count > 0 ? (
              <BadgeNumeric value={count} tone="secondary" className="absolute -top-1.5 -right-1.5" />
            ) : null}
          </Link>

          <Link
            to="/menu"
            className="hidden h-10 items-center rounded-base bg-primary px-5 font-label text-label-lg text-on-primary transition-opacity motion-state hover:opacity-90 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:inline-flex"
          >
            Order Online
          </Link>

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="customer-mobile-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="inline-flex size-10 items-center justify-center rounded-base border border-outline text-on-surface transition-colors motion-state hover:bg-surface-container-low lg:hidden"
          >
            <Icon name={open ? 'close' : 'menu'} size={20} />
          </button>
        </div>
      </div>

      {open ? (
        <nav
          id="customer-mobile-nav"
          aria-label="Customer Navigation"
          className="border-t border-outline px-4 py-3 lg:hidden"
        >
          <ul className="flex flex-col gap-1">
            {MOBILE_LINKS.map((link) => (
              <li key={link.to}>
                {link.anchor ? (
                  <Link
                    to={link.to}
                    onClick={() => setOpen(false)}
                    className="block rounded-base px-3 py-2 font-label text-label-lg text-on-surface-variant hover:bg-surface-container-low"
                  >
                    {link.label}
                  </Link>
                ) : (
                  <NavLink
                    to={link.to}
                    end={link.end}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'block rounded-base px-3 py-2 font-label text-label-lg',
                        isActive
                          ? 'bg-primary-container text-on-primary-container'
                          : 'text-on-surface-variant hover:bg-surface-container-low',
                      )
                    }
                  >
                    {link.label}
                  </NavLink>
                )}
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </header>
  )
}
