import { useAuth } from '../../hooks/useAuth.js'
import { ROLE_LABELS, initialsFor } from '../../lib/roles.js'
import { Icon } from '../ui/Icon.jsx'
import { IconButton } from '../ui/IconButton.jsx'
import { SearchField } from '../ui/PageHeader.jsx'

export function AdminTopbar({ onOpenSidebar }) {
  const { user } = useAuth()

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-outline bg-surface-container-lowest px-4 py-3 sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open navigation"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-base border border-outline bg-surface-container-lowest text-on-surface transition-colors motion-state hover:bg-surface-container-low lg:hidden"
        >
          <Icon name="menu" size={20} />
        </button>

        <SearchField
          id="admin-global-search"
          label="Global search"
          placeholder="Search orders, food items, customers..."
          className="max-w-md"
        />
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <div className="relative">
          <IconButton icon="notifications" label="Notifications" />
          <span aria-hidden="true" className="absolute top-2 right-2 size-2 rounded-full bg-error" />
        </div>

        <div aria-hidden="true" className="hidden h-6 w-px bg-outline sm:block" />

        <button
          type="button"
          className="flex items-center gap-2.5 rounded-base py-1 pr-2 pl-1 transition-colors motion-state hover:bg-surface-container-low"
        >
          <span
            aria-hidden="true"
            className="flex size-8 items-center justify-center rounded-full border border-outline bg-primary-container font-label text-label-md text-on-primary-container"
          >
            {initialsFor(user)}
          </span>
          <span className="hidden flex-col items-start leading-tight sm:flex">
            <span className="font-label text-label-lg text-on-surface">
              {user ? `${user.first_name} ${user.last_name}` : 'Signed in'}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              {user ? ROLE_LABELS[user.role] ?? user.role : ''}
            </span>
          </span>
          <Icon name="keyboard_arrow_down" size={18} className="hidden text-on-surface-variant sm:inline" />
        </button>
      </div>
    </header>
  )
}
