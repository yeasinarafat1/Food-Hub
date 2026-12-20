import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import { cn } from '../../lib/cn.js'
import { ROLE_LABELS, initialsFor } from '../../lib/roles.js'
import { orderService } from '../../services/order.js'
import { BadgeNumeric } from '../ui/Badge.jsx'
import { Brand } from '../ui/Brand.jsx'
import { Icon } from '../ui/Icon.jsx'

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/admin/dashboard', label: 'Dashboard', icon: 'dashboard' },
      { to: '/admin/orders', label: 'Orders', icon: 'receipt_long', showUncompleted: true },
    ],
  },
  {
    label: 'Restaurant Management',
    items: [
      { to: '/admin/menu', label: 'Food Menu', icon: 'restaurant_menu' },
      { to: '/admin/categories', label: 'Categories', icon: 'category' },
      {
        to: '/admin/stocks',
        label: 'Stocks',
        icon: 'inventory_2',
        roles: ['manager', 'admin'],
      },
      { to: '/admin/tables', label: 'Tables & Reservations', icon: 'table_restaurant' },
    ],
  },
  {
    label: 'Business Management',
    items: [
      { to: '/admin/customers', label: 'Customers', icon: 'group' },
      { to: '/admin/staff', label: 'Staff', icon: 'badge' },
      {
        to: '/admin/payments',
        label: 'Payments & Expenses',
        icon: 'account_balance_wallet',
        roles: ['manager', 'admin'],
      },
      {
        to: '/admin/payment-records',
        label: 'Payment Records',
        icon: 'credit_card',
        roles: ['manager', 'admin'],
      },
      { to: '/admin/reports', label: 'Reports & Analytics', icon: 'bar_chart' },
    ],
  },
  {
    label: 'System',
    items: [
      {
        to: '/admin/users',
        label: 'User Management',
        icon: 'manage_accounts',
        adminOnly: true,
      },
      { to: '/admin/settings', label: 'Settings', icon: 'settings' },
    ],
  },
  {
    label: 'Customer View',
    items: [
      { to: '/menu', label: 'Order Food', icon: 'restaurant' },
      { to: '/my-orders', label: 'My Orders', icon: 'receipt_long' },
    ],
  },
]

export function AdminSidebar({ open, onClose }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, accessToken, logout } = useAuth()
  const [uncompletedOrders, setUncompletedOrders] = useState(null)

  useEffect(() => {
    if (!accessToken) return undefined
    let cancelled = false

    function loadUncompleted() {
      orderService
        .listOrders({ uncompleted: 'true', limit: 1 }, accessToken)
        .then((data) => {
          if (!cancelled) setUncompletedOrders(data.pagination.total)
        })
        .catch(() => {})
    }

    loadUncompleted()
    window.addEventListener('orders:changed', loadUncompleted)
    return () => {
      cancelled = true
      window.removeEventListener('orders:changed', loadUncompleted)
    }
  }, [accessToken, pathname])

  async function handleSignOut() {
    onClose?.()
    navigate('/', { replace: true })
    await logout()
    navigate('/signin', { replace: true })
  }

  return (
    <aside
      aria-label="Primary Navigation"
      className={cn(
        'fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col justify-between overflow-y-auto bg-primary text-on-primary',
        'transition-transform motion-enter lg:sticky lg:top-0 lg:h-screen lg:translate-x-0',
        open ? 'translate-x-0' : '-translate-x-full',
      )}
    >
      <div className="flex flex-col gap-6 p-4">
        <div className="flex items-center justify-between px-2 pt-1">
          <Brand inverted subtitle="Restaurant Admin" to="/admin/dashboard" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="inline-flex size-8 items-center justify-center rounded-base text-on-primary/80 transition-colors motion-state hover:bg-on-primary/10 hover:text-on-primary lg:hidden"
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        {NAV_GROUPS.map((group) => (
          <nav key={group.label} aria-label={`${group.label} Menu`} className="flex flex-col gap-1">
            <span className="px-3 pb-1 font-label text-label-sm tracking-wider text-on-primary/60 uppercase">
              {group.label}
            </span>
            {group.items
              .filter(
                (item) =>
                  (!item.adminOnly || user?.role === 'admin') &&
                  (!item.roles || item.roles.includes(user?.role)),
              )
              .map((item) => {
                const active = pathname === item.to
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={onClose}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center justify-between gap-3 rounded-base px-3 py-2.5 font-label text-label-lg transition-colors motion-state',
                      'focus-visible:ring-2 focus-visible:ring-secondary focus-visible:outline-none',
                      active
                        ? 'bg-secondary text-on-secondary'
                        : 'text-on-primary/85 hover:bg-on-primary/10 hover:text-on-primary',
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <Icon name={item.icon} size={20} />
                      <span>{item.label}</span>
                    </span>
                    {item.showUncompleted && uncompletedOrders > 0 ? (
                      <BadgeNumeric
                        value={uncompletedOrders}
                        label={`${item.label} uncompleted`}
                      />
                    ) : null}
                  </Link>
                )
              })}
          </nav>
        ))}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-on-primary/15 p-4">
        <span className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full border border-on-primary/20 bg-on-primary/10 font-label text-label-lg"
          >
            {initialsFor(user)}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-title-sm text-on-primary">
              {user ? `${user.first_name} ${user.last_name}` : 'Signed in'}
            </span>
            <span className="font-body text-body-sm text-on-primary/70">
              {user ? ROLE_LABELS[user.role] ?? user.role : ''}
            </span>
          </span>
        </span>
        <button
          type="button"
          onClick={handleSignOut}
          aria-label="Sign out"
          title="Sign out"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-base text-on-primary/80 transition-colors motion-state hover:bg-on-primary/10 hover:text-on-primary focus-visible:ring-2 focus-visible:ring-secondary focus-visible:outline-none"
        >
          <Icon name="logout" size={20} />
        </button>
      </div>
    </aside>
  )
}
