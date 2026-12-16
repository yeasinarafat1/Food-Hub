import { RESTAURANT_PROFILE } from '../../data/settings.js'
import { useToast } from '../../hooks/useToast.js'
import { Toast } from '../ui/Toast.jsx'
import { Brand } from '../ui/Brand.jsx'
import { FooterLinkGroup } from '../ui/FooterLinkGroup.jsx'

const QUICK_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/menu', label: 'Our Menu' },
  { to: '/#experience', label: 'About Us' },
  { to: '/my-orders#reservations', label: 'Reservations' },
  { to: '/my-orders', label: 'Track My Order' },
  { to: '/signin', label: 'Sign in' },
]

const MENU_LINKS = [
  { label: 'Craft Burgers & Sides', category: 'Burgers' },
  { label: 'Wood-Fired Pizza', category: 'Pizza' },
  { label: 'Fresh Pasta & Steaks', category: 'Pasta & Steaks' },
  { label: 'Rice Bowls & Salads', category: 'Rice Meals' },
  { label: 'Drinks & House Desserts', category: 'Drinks' },
]

const SOCIALS = ['Instagram', 'Facebook', 'X']

export function CustomerFooter() {
  const { message, show, dismiss } = useToast()

  const menuLinks = MENU_LINKS.map((item) => ({
    label: item.label,
    to: `/menu?category=${encodeURIComponent(item.category)}`,
  }))

  return (
    <footer id="footer" className="scroll-mt-24 bg-primary text-on-primary">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-4">
          <Brand inverted subtitle="Craft Kitchen" />
          <p className="max-w-xs text-body-md text-on-primary/80">
            A contemporary neighborhood craft kitchen serving seasonal plates, wood-fired pizzas,
            and honest hospitality.
          </p>
          <ul className="flex items-center gap-3 pt-1">
            {SOCIALS.map((network) => (
              <li key={network}>
                <button
                  type="button"
                  onClick={() => show(`Demo only — ${network} is not linked yet.`)}
                  className="inline-flex h-9 items-center justify-center rounded-base border border-on-primary/20 px-2.5 font-label text-label-md text-on-primary/85 transition-colors motion-state hover:bg-on-primary/10 focus-visible:ring-2 focus-visible:ring-secondary"
                >
                  {network === 'Instagram' ? 'IG' : network === 'Facebook' ? 'FB' : 'X'}
                  <span className="sr-only">{network}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <FooterLinkGroup className="lg:col-span-2" title="Quick Links" links={QUICK_LINKS} />

        <FooterLinkGroup className="lg:col-span-3" title="Menu Categories" links={menuLinks} />

        <div className="flex flex-col gap-2 lg:col-span-3">
          <h2 className="font-label text-label-sm tracking-wider text-on-primary/60 uppercase">
            Visit &amp; Hours
          </h2>
          <p className="text-body-md text-on-primary/85">{RESTAURANT_PROFILE.address}</p>
          <p className="font-mono text-mono-md text-on-primary/85 tabular-nums">
            {RESTAURANT_PROFILE.phone}
          </p>
          <a
            href={`mailto:${RESTAURANT_PROFILE.email}`}
            className="w-fit rounded-base text-body-md text-on-primary/85 transition-colors motion-state hover:text-on-primary focus-visible:ring-2 focus-visible:ring-secondary"
          >
            {RESTAURANT_PROFILE.email}
          </a>
          <p className="text-body-sm text-on-primary/70">{RESTAURANT_PROFILE.hours}</p>
        </div>
      </div>

      <div className="border-t border-on-primary/15">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-3 px-4 py-5 text-body-sm text-on-primary/70 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© 2026 {RESTAURANT_PROFILE.name}. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => show('Demo only — the privacy policy page is not written yet.')}
              className="rounded-base transition-colors motion-state hover:text-on-primary focus-visible:ring-2 focus-visible:ring-secondary"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => show('Demo only — the terms page is not written yet.')}
              className="rounded-base transition-colors motion-state hover:text-on-primary focus-visible:ring-2 focus-visible:ring-secondary"
            >
              Terms of Service
            </button>
          </div>
        </div>
      </div>

      <Toast message={message} onDismiss={dismiss} />
    </footer>
  )
}
