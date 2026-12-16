import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { AdminSidebar } from './AdminSidebar.jsx'
import { AdminTopbar } from './AdminTopbar.jsx'

export function AdminLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false)

  useEffect(() => {
    if (!drawerOpen) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setDrawerOpen(false)
    }
    const previousOverflow = document.body.style.overflow

    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [drawerOpen])

  return (
    <div className="flex min-h-screen bg-surface">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-base focus:bg-surface-container-lowest focus:px-4 focus:py-2 focus:text-label-lg focus:text-on-surface focus:ring-2 focus:ring-primary"
      >
        Skip to content
      </a>

      <AdminSidebar open={drawerOpen} onClose={() => setDrawerOpen(false)} />

      {drawerOpen ? (
        <div
          aria-hidden="true"
          onClick={() => setDrawerOpen(false)}
          className="fixed inset-0 z-30 bg-on-surface/40 lg:hidden"
        />
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <AdminTopbar onOpenSidebar={() => setDrawerOpen(true)} />

        <main
          id="admin-main"
          tabIndex={-1}
          className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-6 p-4 outline-none sm:p-6"
        >
          <Outlet />
        </main>
      </div>
    </div>
  )
}
