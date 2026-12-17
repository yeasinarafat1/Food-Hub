import { Link, Outlet, useLocation } from 'react-router-dom'
import { Brand } from '../ui/Brand.jsx'
import { Icon } from '../ui/Icon.jsx'

const PANEL_COPY = {
  '/signin': {
    eyebrow: 'Welcome Back',
    title: 'Your Table & Favorite Dishes Await.',
    description:
      'Sign in to reorder your favorites, follow live kitchen updates, and manage upcoming table reservations.',
  },
  '/signup': {
    eyebrow: 'Join FoodHub',
    title: 'Faster Ordering, Effortless Reservations.',
    description:
      'Create your guest profile to save favorite dishes, receive chef tasting invites, and enjoy one-tap table bookings.',
  },
}

export function AuthLayout() {
  const { pathname } = useLocation()
  const copy = PANEL_COPY[pathname] ?? PANEL_COPY['/signin']

  return (
    <div className="flex min-h-screen bg-surface">
      <section
        aria-label="FoodHub"
        className="relative isolate hidden w-1/2 flex-col justify-between overflow-hidden bg-primary p-12 text-on-primary lg:flex"
      >
        <img
          src="/images/auth-panel.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-primary/90 via-primary/75 to-primary/95"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-secondary/20 blur-2xl"
        />

        <Brand inverted subtitle="Craft Kitchen" to="/" className="relative z-10" />

        <div className="relative z-10 flex max-w-md flex-col gap-4">
          <p className="font-label text-label-md tracking-widest text-secondary-container uppercase">
            {copy.eyebrow}
          </p>
          <h1 className="text-display-lg-mobile text-balance text-on-primary">{copy.title}</h1>
          <p className="text-body-lg text-pretty text-on-primary/85">{copy.description}</p>
        </div>

        <p className="relative z-10 text-body-sm text-on-primary/70">
          FoodHub Bistro &amp; Kitchen · 742 Evergreen Terrace, Portland
        </p>
      </section>

      <main className="flex flex-1 flex-col justify-center px-4 py-10 sm:px-12">
        <div className="mx-auto flex w-full max-w-md flex-col gap-8">
          <div className="flex items-center justify-between lg:hidden">
            <Brand subtitle="Craft Kitchen" to="/" />
            <Link
              to="/"
              className="inline-flex items-center gap-1 rounded-base text-label-md text-on-surface-variant hover:text-on-surface focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Icon name="arrow_back" size={16} />
              Home
            </Link>
          </div>

          <Outlet />
        </div>
      </main>
    </div>
  )
}
