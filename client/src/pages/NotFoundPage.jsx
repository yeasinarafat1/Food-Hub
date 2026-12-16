import { Link } from 'react-router-dom'
import { Brand } from '../components/ui/Brand.jsx'
import { Button } from '../components/ui/Button.jsx'
import { Icon } from '../components/ui/Icon.jsx'
import { RESTAURANT_PROFILE } from '../data/settings.js'

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <header className="border-b border-outline bg-surface-container-lowest">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Brand subtitle="Craft Kitchen" />
          <Button as={Link} to="/menu" className="h-10 px-4 sm:px-5">
            Order Online
          </Button>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-16 sm:px-6">
        <div className="flex w-full max-w-lg flex-col items-center gap-6 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
            <Icon name="room_service" size={32} />
          </span>

          <div className="flex flex-col gap-2">
            <p className="font-label text-label-md tracking-widest text-primary uppercase tabular-nums">
              Error 404
            </p>
            <h1 className="text-display-lg-mobile text-balance text-on-surface sm:text-display-lg">
              This Table Isn&apos;t on Our Floor Plan
            </h1>
            <p className="text-body-lg text-pretty text-on-surface-variant">
              The page you are looking for may have been moved, removed from our seasonal menu, or
              the link might be mistyped.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button as={Link} to="/" icon="home" className="h-11 px-5">
              Back to Home
            </Button>
            <Button as={Link} to="/menu" variant="outline" className="h-11 px-5">
              Explore Our Menu
            </Button>
          </div>
        </div>
      </main>

      <footer className="bg-primary py-8 text-on-primary">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
          <p className="text-title-lg">{RESTAURANT_PROFILE.name}</p>
          <p className="text-body-sm text-on-primary/75">
            {RESTAURANT_PROFILE.address} · {RESTAURANT_PROFILE.hours}
          </p>
        </div>
      </footer>
    </div>
  )
}
