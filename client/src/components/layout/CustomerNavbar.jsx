import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import { useCart } from '../../hooks/useCart.js'
import { cn } from '../../lib/cn.js'
import { isStaffRole } from '../../lib/roles.js'
import { BadgeNumeric } from '../ui/Badge.jsx'
import { Brand } from '../ui/Brand.jsx'
import { Icon } from '../ui/Icon.jsx'

const LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/menu', label: 'Our Menu' },
  // Section anchors use plain links so only real pages get the active style.
  { to: '/#experience', label: 'About Us', anchor: true },
  { to: '/reservations', label: 'Reservations' },
  { to: '/#footer', label: 'Contact', anchor: true },
]

function initialsFor(person) {
  return `${person.first_name?.[0] ?? ''}${person.last_name?.[0] ?? ''}`.toUpperCase()
}

export function CustomerNavbar() {
  const [open, setOpen] = useState(false)
  const { count } = useCart()
  const { user, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()

  const canOpenAdmin = isAuthenticated && isStaffRole(user?.role)

  const mobileLinks = [
    ...LINKS,
    { to: '/profile', label: 'My Profile & Payments' },
    { to: '/my-orders', label: 'My Orders' },
    ...(canOpenAdmin ? [{ to: '/admin/dashboard', label: 'Admin Dashboard' }] : []),
    ...(isAuthenticated ? [] : [{ to: '/signin', label: 'Sign in' }]),
  ]

  async function handleSignOut() {
    setOpen(false)
    await logout()
    navigate('/')
  }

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
          {isAuthenticated ? (
            <>
              {canOpenAdmin ? (
                <Link
                  to="/admin/dashboard"
                  className="hidden h-10 items-center gap-1.5 rounded-base px-3 font-label text-label-lg text-on-surface-variant transition-colors motion-state hover:bg-surface-container-low hover:text-on-surface focus-visible:ring-2 focus-visible:ring-primary sm:inline-flex"
                >
                  <Icon name="admin_panel_settings" size={18} />
                  Admin
                </Link>
              ) : null}
              <Link
                to="/profile"
                className="hidden h-10 items-center gap-2 rounded-base px-2 font-label text-label-lg text-on-surface-variant transition-colors motion-state hover:bg-surface-container-low hover:text-on-surface focus-visible:ring-2 focus-visible:ring-primary sm:inline-flex"
              >
                <span
                  aria-hidden="true"
                  className="flex size-8 items-center justify-center rounded-full bg-primary-container font-label text-label-md text-on-primary-container"
                >
                  {initialsFor(user)}
                </span>
                <span className="max-w-24 truncate">{user.first_name}</span>
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="hidden h-10 items-center rounded-base px-3 font-label text-label-lg text-on-surface-variant transition-colors motion-state hover:bg-surface-container-low hover:text-on-surface focus-visible:ring-2 focus-visible:ring-primary sm:inline-flex"
              >
                Sign out
              </button>
            </>
          ) : (
            <Link
              to="/signin"
              className="hidden h-10 items-center gap-1.5 rounded-base px-3 font-label text-label-lg text-on-surface-variant transition-colors motion-state hover:bg-surface-container-low hover:text-on-surface focus-visible:ring-2 focus-visible:ring-primary sm:inline-flex"
            >
              <Icon name="person" size={18} />
              Sign in
            </Link>
          )}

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
            {mobileLinks.map((link) => (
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

          {isAuthenticated ? (
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-outline pt-3">
              <span className="px-3 font-label text-label-lg text-on-surface">{user.first_name}</span>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-base px-3 py-2 font-label text-label-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface focus-visible:ring-2 focus-visible:ring-primary"
              >
                Sign out
              </button>
            </div>
          ) : null}
        </nav>
      ) : null}
    </header>
  )
}
