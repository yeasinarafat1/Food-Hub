import { Link, useLocation } from 'react-router-dom'
import { cn } from '../../lib/cn.js'
import { BadgeNumeric } from '../ui/Badge.jsx'
import { Brand } from '../ui/Brand.jsx'
import { Icon } from '../ui/Icon.jsx'

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/admin/dashboard', label: 'Dashboard', icon: 'dashboard' },
      { to: '/admin/orders', label: 'Orders', icon: 'receipt_long', badge: 8 },
    ],
  },
  {
    label: 'Restaurant Management',
    items: [
      { to: '/admin/menu', label: 'Food Menu', icon: 'restaurant_menu' },
      { to: '/admin/categories', label: 'Categories', icon: 'category' },
      { to: '/admin/tables', label: 'Tables & Reservations', icon: 'table_restaurant' },
    ],
  },
  {
    label: 'Business Management',
    items: [
      { to: '/admin/customers', label: 'Customers', icon: 'group' },
      { to: '/admin/staff', label: 'Staff', icon: 'badge' },
      { to: '/admin/payments', label: 'Payments & Expenses', icon: 'account_balance_wallet' },
      { to: '/admin/reports', label: 'Reports & Analytics', icon: 'bar_chart' },
    ],
  },
  {
    label: 'System',
    items: [{ to: '/admin/settings', label: 'Settings', icon: 'settings' }],
  },
]

export function AdminSidebar({ open, onClose }) {
  const { pathname } = useLocation()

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
            {group.items.map((item) => {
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
                  {item.badge ? (
                    <BadgeNumeric value={item.badge} label={`${item.label} pending`} />
                  ) : null}
                </Link>
              )
            })}
          </nav>
        ))}
      </div>

      <div className="border-t border-on-primary/15 p-4">
        <button
          type="button"
          className="flex w-full items-center justify-between gap-3 rounded-base p-2 text-left transition-colors motion-state hover:bg-on-primary/10"
        >
          <span className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center rounded-full border border-on-primary/20 bg-on-primary/10 font-label text-label-lg"
            >
              DM
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-title-sm text-on-primary">Daniel Mercer</span>
              <span className="font-body text-body-sm text-on-primary/70">Admin</span>
            </span>
          </span>
          <Icon name="expand_more" size={18} className="text-on-primary/70" />
        </button>
      </div>
    </aside>
  )
}
