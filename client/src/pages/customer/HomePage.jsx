import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button.jsx'
import { CategoryCard } from '../../components/ui/CategoryCard.jsx'
import { DishCard } from '../../components/ui/DishCard.jsx'
import { Input } from '../../components/ui/Form.jsx'
import { Hero } from '../../components/ui/Hero.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { TestimonialCard } from '../../components/ui/TestimonialCard.jsx'
import { Toast } from '../../components/ui/Toast.jsx'
import { useCart } from '../../hooks/useCart.js'
import { useToast } from '../../hooks/useToast.js'
import { HOME_CATEGORIES, TESTIMONIALS } from '../../data/home.js'
import { menuService } from '../../services/menu.js'

export function HomePage() {
  const navigate = useNavigate()
  const { add } = useCart()
  const { message, show, dismiss } = useToast()
  const [email, setEmail] = useState('')
  const [feedback, setFeedback] = useState(null)
  const [featured, setFeatured] = useState([])

  useEffect(() => {
    let cancelled = false

    menuService
      .listPublicFoodItems({ limit: 100 })
      .then((data) => {
        if (cancelled) return
        setFeatured(
          data.items.slice(0, 5).map((item) => {
            const discount = item.discount > 0 ? item.discount : null
            return {
              ...item,
              price: discount ?? item.price,
              originalPrice: discount ? item.price : null,
            }
          }),
        )
      })
      .catch(() => {
        if (!cancelled) setFeatured([])
      })

    return () => {
      cancelled = true
    }
  }, [])

  const [leadDish, popularDish, ...moreDishes] = featured

  function addDish(dish) {
    add(dish)
    show(`Added ${dish.name} to your order`)
  }

  function handleNewsletter(event) {
    event.preventDefault()
    const value = email.trim()

    if (!value || !value.includes('@')) {
      setFeedback({ tone: 'error', text: 'Please enter a valid email address.' })
      return
    }

    setFeedback({ tone: 'success', text: 'Demo only — subscriptions are not wired yet.' })
    setEmail('')
  }

  return (
    <>
      <Hero
        eyebrow="Seasonal Craft Kitchen · Portland"
        title="Honest Ingredients, Elevated Everyday Dining."
        description="From wood-fired sourdough pizzas and dry-aged burgers to slow-simmered pastas, every dish is prepared to order in our open kitchen for dine-in, takeaway, or doorstep delivery."
        actions={
          <>
            <Button as={Link} to="/menu" icon="arrow_forward" iconPosition="end" className="h-11 px-5">
              Explore Menu
            </Button>
            <Button as={Link} to="/my-orders#reservations" variant="outline" className="h-11 px-5">
              Reserve a Table
            </Button>
          </>
        }
        media={
          <div className="relative flex min-h-[360px] items-end overflow-hidden rounded-lg border border-outline bg-primary sm:min-h-[460px]">
            <img
              src="/images/hero-dining.jpg"
              alt="Signature plated dish served on a dark table at FoodHub"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-primary/80 via-primary/20 to-transparent"
            />
            <div className="relative m-5 flex w-[calc(100%-2.5rem)] items-center justify-between gap-4 rounded-md border border-outline bg-surface-container-lowest p-4 shadow-card sm:max-w-xs">
              <div>
                <p className="font-label text-label-sm tracking-wider text-primary uppercase">
                  Tonight&apos;s Feature
                </p>
                <p className="text-title-md text-on-surface">Wood-Fired &amp; Smash Classics</p>
              </div>
              <Link
                to="/menu"
                aria-label="Order tonight's feature"
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary transition-opacity motion-state hover:opacity-90 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                <Icon name="arrow_forward" size={18} />
              </Link>
            </div>
          </div>
        }
      >
        <div className="flex flex-wrap items-center gap-8 border-t border-outline pt-4">
          <div className="flex items-center gap-2.5">
            <Icon name="schedule" className="text-primary" />
            <div>
              <p className="text-title-sm text-on-surface">Open Daily</p>
              <p className="text-body-sm text-on-surface-variant">10:00 AM – 11:00 PM</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Icon name="star" className="text-warning" />
            <div>
              <p className="text-title-sm text-on-surface tabular-nums">4.9 / 5.0 Rating</p>
              <p className="text-body-sm text-on-surface-variant tabular-nums">
                1,240+ Verified Guests
              </p>
            </div>
          </div>
        </div>
      </Hero>

      <section className="border-y border-outline bg-surface-container-low py-14">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-8 px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-label text-label-md tracking-widest text-primary uppercase">
                Browse By Craving
              </p>
              <h2 className="mt-1 text-headline-lg text-on-surface">Explore Our Kitchen</h2>
            </div>
            <Link
              to="/menu"
              className="inline-flex w-fit items-center gap-1 rounded-base font-label text-label-lg text-primary hover:underline focus-visible:ring-2 focus-visible:ring-primary"
            >
              View Full Menu
              <Icon name="arrow_forward" size={18} />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {HOME_CATEGORIES.map((category) => (
              <CategoryCard
                key={category.category}
                label={category.label}
                icon={category.icon}
                image={category.image}
                to={`/menu?category=${encodeURIComponent(category.category)}`}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto flex max-w-[1200px] flex-col gap-10 px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <p className="font-label text-label-md tracking-widest text-primary uppercase">
            Signature Selections
          </p>
          <h2 className="mt-1 text-headline-lg text-on-surface">
            Made with Passion, Served with Love
          </h2>
          <p className="mt-2 text-body-lg text-on-surface-variant">
            Our most-requested plates, crafted daily from locally sourced produce and prime cuts.
          </p>
        </div>

        {leadDish && popularDish ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <DishCard
              dish={leadDish}
              layout="row"
              badge="Chef's Choice"
              className="lg:col-span-7"
              onAdd={addDish}
              onCustomize={(dish) => navigate(`/menu?dish=${dish.id}`)}
            />
            <DishCard
              dish={popularDish}
              badge="Most Popular"
              mediaClassName="h-56"
              className="lg:col-span-5"
              onAdd={addDish}
              onCustomize={(dish) => navigate(`/menu?dish=${dish.id}`)}
            />
          </div>
        ) : null}

        {moreDishes.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {moreDishes.map((dish) => (
              <DishCard
                key={dish.id}
                dish={dish}
                onAdd={addDish}
                onCustomize={(item) => navigate(`/menu?dish=${item.id}`)}
              />
            ))}
          </div>
        ) : null}
      </section>

      <section className="relative overflow-hidden bg-primary text-on-primary">
        <img
          src="/images/tasting-band.jpg"
          alt=""
          aria-hidden="true"
          loading="lazy"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-primary via-primary/90 to-primary/45"
        />
        <div className="relative mx-auto max-w-[1200px] px-4 py-20 sm:px-6 lg:py-24">
          <div className="flex max-w-xl flex-col gap-5">
            <p className="font-label text-label-md tracking-widest text-secondary-container uppercase">
              Chef&apos;s Daily Tasting
            </p>
            <h2 className="text-display-lg-mobile text-balance text-on-primary sm:text-display-lg">
              Good Food. Great Moments.
            </h2>
            <p className="text-body-lg text-pretty text-on-primary/90">
              Discover our chef&apos;s special selections, prepared fresh every day with seasonal
              Pacific Northwest harvests and wood-fired craft.
            </p>
            <div className="pt-2">
              <Button as={Link} to="/menu" variant="secondary" icon="arrow_forward" iconPosition="end">
                Explore Chef&apos;s Specials
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section
        id="experience"
        className="mx-auto grid max-w-[1200px] scroll-mt-24 grid-cols-1 items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:gap-14 lg:py-20"
      >
        <div className="grid grid-cols-12 items-end gap-4 lg:col-span-6">
          <div className="col-span-8 h-80 overflow-hidden rounded-md border border-outline bg-primary-container">
            <img
              src="/images/story/dining-room.jpg"
              alt="Warm FoodHub dining room with oak tables set for dinner"
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="col-span-4 flex flex-col gap-4">
            <div className="h-44 overflow-hidden rounded-md border border-outline bg-surface-container">
              <img
                src="/images/story/chef-plating.jpg"
                alt="Chef finishing a plated dish in the open kitchen"
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="rounded-md bg-primary-container p-4 text-on-primary-container">
              <p className="text-headline-md tabular-nums">100%</p>
              <p className="text-body-sm">Local Farm Produce</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-5 lg:col-span-6">
          <p className="font-label text-label-md tracking-widest text-primary uppercase">
            Our Story &amp; Atmosphere
          </p>
          <h2 className="text-headline-lg text-balance text-on-surface">
            A Warm Dining Room Built Around an Open Hearth
          </h2>
          <p className="text-body-lg text-pretty text-on-surface-variant">
            Led by Executive Chef Mateo Alvarez, FoodHub was created to bridge neighborhood
            hospitality with culinary precision. Our dining room pairs deep forest green banquettes
            and natural oak tables with the energy of a live-fire kitchen.
          </p>
          <p className="text-body-md text-pretty text-on-surface-variant">
            Whether you join us for an unhurried dinner, pick up lunch on your walk, or host a
            celebration with friends, every plate receives the same care.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Button as={Link} to="/my-orders#reservations" className="h-11 px-5">
              Reserve Your Experience
            </Button>
            <Button as={Link} to="/menu" variant="outline" className="h-11 px-5">
              Browse Our Menu
            </Button>
          </div>
        </div>
      </section>

      <section className="border-y border-outline bg-surface-container-low py-16">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="flex flex-col gap-5 lg:col-span-5">
            <p className="font-label text-label-md tracking-widest text-primary uppercase">
              Table Reservations
            </p>
            <h2 className="text-headline-lg text-on-surface">Your Table Is Waiting</h2>
            <p className="text-body-lg text-pretty text-on-surface-variant">
              Reserve an intimate table for two or book our private dining alcove for groups up to 16
              guests. Instant confirmation with zero booking fees.
            </p>
            <dl className="grid grid-cols-2 gap-4 border-y border-outline py-3">
              <div>
                <dt className="text-title-sm text-on-surface">Lunch &amp; Dinner</dt>
                <dd className="text-body-sm text-on-surface-variant">10:00 AM – 11:00 PM</dd>
              </div>
              <div>
                <dt className="text-title-sm text-on-surface">Group Bookings</dt>
                <dd className="text-body-sm text-on-surface-variant">Parties up to 16 guests</dd>
              </div>
            </dl>
            <div>
              <Button as={Link} to="/my-orders#reservations" icon="event">
                Book a Table Now
              </Button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="relative flex min-h-[320px] items-end justify-end overflow-hidden rounded-lg border border-outline bg-surface-container-lowest p-5 sm:p-8">
              <img
                src="/images/reservation/table.jpg"
                alt="Table set with wine glasses and cutlery in the dining room"
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-primary/50 via-transparent to-transparent" aria-hidden="true" />
              <div className="relative rounded-md border border-outline bg-surface-container-lowest p-4 shadow-card">
                <p className="font-label text-label-sm tracking-wider text-primary uppercase">
                  Instant confirmation
                </p>
                <p className="text-title-md text-on-surface">Zero booking fees</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto flex max-w-[1200px] flex-col gap-10 px-4 py-16 sm:px-6 lg:py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-label text-label-md tracking-widest text-primary uppercase">
              Guest Stories
            </p>
            <h2 className="mt-1 text-headline-lg text-on-surface">Loved by Diners Across Town</h2>
          </div>
          <p className="font-label text-label-lg text-on-surface tabular-nums">
            4.9 ★ Average Across 1,240+ Reviews
          </p>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          <TestimonialCard {...TESTIMONIALS.featured} variant="featured" className="lg:col-span-7" />
          <div className="flex flex-col justify-between gap-6 lg:col-span-5">
            {TESTIMONIALS.supporting.map((testimonial) => (
              <TestimonialCard key={testimonial.name} {...testimonial} />
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-outline bg-primary-container py-14">
        <div className="mx-auto flex max-w-[1200px] flex-col justify-between gap-8 px-4 sm:px-6 lg:flex-row lg:items-center">
          <div className="flex max-w-lg flex-col gap-2">
            <h2 className="text-headline-lg text-on-primary-container">Something Delicious Is Coming.</h2>
            <p className="text-body-md text-on-primary-container/85">
              Join our table list for seasonal menu previews, chef tasting invites, and exclusive
              subscriber offers.
            </p>
          </div>

          <form onSubmit={handleNewsletter} className="flex w-full max-w-md flex-col gap-2">
            <div className="flex flex-col gap-3 sm:flex-row">
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <Input
                id="newsletter-email"
                type="email"
                name="email"
                autoComplete="email"
                required
                placeholder="Enter your email address"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="flex-1 bg-surface-container-lowest"
              />
              <Button type="submit" className="shrink-0">
                Subscribe
              </Button>
            </div>
            {feedback ? (
              <p
                role="status"
                className={
                  feedback.tone === 'error'
                    ? 'text-body-sm text-error'
                    : 'text-body-sm text-on-primary-container'
                }
              >
                {feedback.text}
              </p>
            ) : null}
          </form>
        </div>
      </section>

      <Toast message={message} onDismiss={dismiss} />
    </>
  )
}
