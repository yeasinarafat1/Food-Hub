import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Button } from '../../components/ui/Button.jsx'
import { Card } from '../../components/ui/Card.jsx'
import { CartItem } from '../../components/ui/CartItem.jsx'
import { DishCard } from '../../components/ui/DishCard.jsx'
import { FilterChips } from '../../components/ui/FilterChips.jsx'
import { Field, Input, Select } from '../../components/ui/Form.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { SearchField } from '../../components/ui/PageHeader.jsx'
import { QuantityStepper } from '../../components/ui/QuantityStepper.jsx'
import { EmptyState } from '../../components/ui/StatCard.jsx'
import { Toast } from '../../components/ui/Toast.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useCart } from '../../hooks/useCart.js'
import { useToast } from '../../hooks/useToast.js'
import { cn } from '../../lib/cn.js'
import { formatMoney } from '../../lib/format.js'
import {
  FAKE_CARD_HINT,
  PAYMENT_STATUS_META,
  formatCardNumberInput,
  formatExpiryInput,
} from '../../lib/order.js'
import { formatReservationDateTime } from '../../lib/reservation.js'
import { CUSTOMIZATION_OPTIONS, PORTION_OPTIONS } from '../../data/menu.js'
import { categoryService } from '../../services/category.js'
import { menuService } from '../../services/menu.js'
import { orderService } from '../../services/order.js'
import { reservationService } from '../../services/reservation.js'

const ORDER_TYPE_OPTIONS = [
  { value: 'dine-in', label: 'Dine-In' },
  { value: 'delivery', label: 'Delivery' },
]

const PAYMENT_OPTIONS = [
  { value: 'card', label: 'Credit / Debit Card (fake)' },
  { value: 'online', label: 'Online Payment (fake)' },
  { value: 'cash', label: 'Cash' },
]

const EMPTY_CARD = { cardholderName: '', cardNumber: '', expiry: '', cvc: '' }
const EMPTY_DELIVERY = { street: '', city: '', area: '', note: '' }

function errorMessage(error) {
  if (error?.errors?.length) {
    return error.errors.map((issue) => issue.message).join(' ')
  }
  return error?.message ?? 'Something went wrong. Please try again.'
}

const SORT_OPTIONS = [
  { value: 'featured', label: 'Sort: Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
]

function toStorefrontDish(item) {
  const discount = item.discount > 0 ? item.discount : null
  const price = discount ?? item.price
  return {
    ...item,
    price,
    originalPrice: discount ? item.price : null,
  }
}

export function MenuPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { items, count, add, setQty, clear } = useCart()
  const { message, show, dismiss } = useToast()
  const { user, accessToken } = useAuth()

  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('featured')
  const [orderType, setOrderType] = useState('delivery')
  const [paymentMethod, setPaymentMethod] = useState('card')
  const [contact, setContact] = useState({ name: null, phone: null, email: null })
  const [delivery, setDelivery] = useState(EMPTY_DELIVERY)
  const [card, setCard] = useState(EMPTY_CARD)
  const [reservationId, setReservationId] = useState('')
  const [reservationsState, setReservationsState] = useState({ key: null, list: [] })
  const [submitting, setSubmitting] = useState(false)
  const [orderError, setOrderError] = useState(null)
  const [placedOrder, setPlacedOrder] = useState(null)
  const [quoteState, setQuoteState] = useState({ key: null, data: null, error: null })
  const [dishes, setDishes] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    Promise.all([
      menuService.listPublicFoodItems({ page: 1, limit: 100 }),
      categoryService.listCategories({ page: 1, limit: 100 }),
    ])
      .then(([itemsData, categoriesData]) => {
        if (cancelled) return
        setDishes(itemsData.items.map(toStorefrontDish))
        setCategories(categoriesData.categories)
      })
      .catch((loadError) => {
        if (cancelled) return
        setError(loadError.message ?? 'Could not load the menu.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const categoryNames = useMemo(
    () => categories.map((entry) => entry.name),
    [categories],
  )

  // Category and dish deep links live in the URL so the footer links and the
  // home page cards can drive this page without extra synchronisation state.
  const requestedCategory = searchParams.get('category')
  const category = categoryNames.includes(requestedCategory) ? requestedCategory : 'All'
  const requestedDish = searchParams.get('dish')
  const detailDish = dishes.find((dish) => String(dish.id) === requestedDish) ?? null

  function setParam(name, value) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value) next.set(name, value)
        else next.delete(name)
        return next
      },
      { replace: true },
    )
  }

  function selectCategory(value) {
    setParam('category', value === 'All' ? '' : value)
  }

  function openDetail(dish) {
    setParam('dish', String(dish.id))
  }

  function closeDetail() {
    setParam('dish', '')
  }

  const categoryChips = useMemo(
    () => [
      { value: 'All', label: 'All Dishes', count: dishes.length },
      ...categoryNames.map((name) => ({
        value: name,
        label: name,
        count: dishes.filter((dish) => dish.category === name).length,
      })),
    ],
    [categoryNames, dishes],
  )

  const visibleDishes = useMemo(() => {
    const term = query.trim().toLowerCase()
    const filtered = dishes.filter((dish) => {
      const matchesCategory = category === 'All' || dish.category === category
      const matchesQuery =
        !term ||
        dish.name.toLowerCase().includes(term) ||
        dish.description.toLowerCase().includes(term)
      return matchesCategory && matchesQuery
    })

    if (sort === 'price-asc') return [...filtered].sort((a, b) => a.price - b.price)
    if (sort === 'price-desc') return [...filtered].sort((a, b) => b.price - a.price)
    return [...filtered].sort((a, b) => Number(b.featured) - Number(a.featured))
  }, [dishes, category, query, sort])

  function addDish(dish) {
    add(dish)
    show(`Added ${dish.name} to your bag`)
  }

  function addCustomized(dish, { qty, unitPrice, options }) {
    add(dish, { qty, ...(options.length > 0 ? { unitPrice, options } : {}) })
    show(`Added ${qty} × ${dish.name} to your bag`)
    closeDetail()
  }

  function retryLoad() {
    setError(null)
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  function changeQty(key, qty) {
    setQty(key, qty)
  }

  const defaultName = user ? `${user.first_name} ${user.last_name}`.trim() : ''
  const defaultPhone = user?.phone_number ?? ''
  const defaultEmail = user?.email ?? ''
  const nameValue = contact.name ?? defaultName
  const phoneValue = contact.phone ?? defaultPhone
  const emailValue = contact.email ?? defaultEmail

  useEffect(() => {
    if (!accessToken) return undefined
    let cancelled = false

    reservationService
      .listMyReservations(accessToken)
      .then((list) => {
        if (!cancelled) setReservationsState({ key: accessToken, list })
      })
      .catch(() => {
        if (!cancelled) setReservationsState({ key: accessToken, list: [] })
      })

    return () => {
      cancelled = true
    }
  }, [accessToken])

  const reservationsLoading = Boolean(accessToken) && reservationsState.key !== accessToken
  const eligibleReservations = useMemo(() => {
    if (!accessToken || reservationsState.key !== accessToken) return []
    return reservationsState.list.filter((reservation) =>
      ['confirmed', 'seated'].includes(reservation.status),
    )
  }, [accessToken, reservationsState])
  const selectedReservationId = eligibleReservations.some(
    (reservation) => reservation.id === reservationId,
  )
    ? reservationId
    : (eligibleReservations[0]?.id ?? '')

  const quotePayload = useMemo(
    () => ({
      type: orderType,
      items: items.map((item) => ({
        menuItem: item.id,
        quantity: item.qty,
        portion: item.portion ?? 'standard',
        extras: item.extras ?? [],
      })),
    }),
    [items, orderType],
  )
  const quoteKey = JSON.stringify(quotePayload)

  useEffect(() => {
    if (quotePayload.items.length === 0) return undefined

    let cancelled = false
    const timer = setTimeout(() => {
      orderService
        .quoteOrder(quotePayload)
        .then((data) => {
          if (!cancelled) setQuoteState({ key: quoteKey, data, error: null })
        })
        .catch((error) => {
          if (!cancelled) setQuoteState({ key: quoteKey, data: null, error: errorMessage(error) })
        })
    }, 200)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [quotePayload, quoteKey])

  const quoteData = quoteState.key === quoteKey ? quoteState.data : null
  const quoteError = quoteState.key === quoteKey ? quoteState.error : null
  const quoteLoading = items.length > 0 && quoteState.key !== quoteKey

  function updateField(setter, field, value) {
    setOrderError(null)
    setter((current) => ({ ...current, [field]: value }))
  }

  async function placeOrder(event) {
    event.preventDefault()
    if (!accessToken || !quoteData || submitting || items.length === 0) return
    if (orderType === 'dine-in' && !selectedReservationId) return

    setSubmitting(true)
    setOrderError(null)

    const payload = {
      type: orderType,
      items: items.map((item) => ({
        menuItem: item.id,
        quantity: item.qty,
        portion: item.portion ?? 'standard',
        extras: item.extras ?? [],
      })),
      customerName: nameValue.trim(),
      customerPhone: phoneValue.trim(),
      customerEmail: emailValue.trim(),
      payment:
        paymentMethod === 'card'
          ? {
              method: 'card',
              card: {
                cardholderName: (card.cardholderName || nameValue).trim(),
                cardNumber: card.cardNumber.trim(),
                expiry: card.expiry.trim(),
                cvc: card.cvc.trim(),
              },
            }
          : { method: paymentMethod },
    }

    if (orderType === 'delivery') {
      payload.deliveryAddress = {
        street: delivery.street.trim(),
        city: delivery.city.trim(),
        area: delivery.area.trim(),
        note: delivery.note.trim(),
      }
    } else {
      payload.reservationId = selectedReservationId
    }

    try {
      const { order } = await orderService.createOrder(payload, accessToken)
      setPlacedOrder(order)
      clear()
      setCard(EMPTY_CARD)
      setDelivery(EMPTY_DELIVERY)
      show(`Order ${order.orderNumber} placed`)
    } catch (error) {
      setOrderError(errorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  function resetFilters() {
    selectCategory('All')
    setQuery('')
    setSort('featured')
  }

  return (
    <>
      <section className="border-b border-outline bg-surface-container-low py-10 sm:py-12">
        <div className="mx-auto flex max-w-[1200px] flex-col justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-end">
          <div className="flex max-w-xl flex-col gap-2">
            <p className="font-label text-label-md tracking-widest text-primary uppercase">
              Freshly Prepared Daily
            </p>
            <h1 className="text-headline-lg text-on-surface">Our Seasonal Menu</h1>
            <p className="text-body-lg text-on-surface-variant">
              Click any dish to customize portions, toppings, and dietary notes before adding to your
              order.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <SearchField
              id="menu-search"
              label="Search dishes"
              placeholder="Search dishes…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-full sm:w-64"
            />
            <div className="flex flex-col">
              <label htmlFor="menu-sort" className="sr-only">
                Sort dishes
              </label>
              <Select
                id="menu-sort"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className="w-auto bg-surface-container-lowest"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto flex max-w-[1200px] flex-col gap-8 px-4 py-10 sm:px-6">
        <FilterChips
          label="Menu categories"
          items={categoryChips}
          value={category}
          onChange={selectCategory}
        />

        {loading ? (
          <p
            role="status"
            className="rounded-md border border-outline bg-surface-container-lowest p-8 text-center text-body-md text-on-surface-variant shadow-card"
          >
            Loading menu…
          </p>
        ) : error ? (
          <EmptyState
            icon="cloud_off"
            title="Could not load the menu"
            description={error}
            action={
              <Button variant="outline" size="sm" onClick={retryLoad}>
                Try again
              </Button>
            }
          />
        ) : visibleDishes.length === 0 ? (
          <EmptyState
            icon="search_off"
            title="No dishes found"
            description="Try another category or search term."
            action={
              <Button variant="outline" size="sm" onClick={resetFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visibleDishes.map((dish) => (
              <DishCard
                key={dish.id}
                dish={dish}
                onAdd={addDish}
                onCustomize={openDetail}
              />
            ))}
          </div>
        )}
      </section>

      <section id="checkout" className="scroll-mt-24 border-t border-outline bg-surface-container-low py-14">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-8 px-4 sm:px-6">
          <div>
            <p className="font-label text-label-md tracking-widest text-primary uppercase">
              Express Checkout
            </p>
            <h2 className="mt-1 text-headline-lg text-on-surface">Review Your Order &amp; Checkout</h2>
          </div>

          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            <Card className="flex flex-col gap-5 p-6 lg:col-span-5">
              <div className="flex items-center justify-between gap-2 border-b border-outline pb-3">
                <h3 className="text-title-lg text-on-surface">Your Bag</h3>
                <span className="text-body-sm text-on-surface-variant tabular-nums">
                  {count} {count === 1 ? 'item' : 'items'}
                </span>
              </div>

              {items.length === 0 ? (
                <EmptyState
                  icon="shopping_bag"
                  title="Your bag is empty"
                  description="Add a dish from the menu above to start an order."
                />
              ) : (
                <div className="divide-y divide-outline">
                  {items.map((item) => (
                    <CartItem key={item.key} item={item} onQtyChange={changeQty} />
                  ))}
                </div>
              )}

              <div className="flex flex-col gap-2 rounded-base border border-outline bg-surface p-4">
                {items.length === 0 ? (
                  <>
                    <div className="flex justify-between text-body-md text-on-surface-variant">
                      <span>Subtotal</span>
                      <span className="tabular-nums">{formatMoney(0)}</span>
                    </div>
                    <div className="flex justify-between border-t border-outline pt-2 text-title-lg text-on-surface">
                      <span>Total</span>
                      <span className="text-primary tabular-nums">{formatMoney(0)}</span>
                    </div>
                  </>
                ) : quoteError ? (
                  <p role="alert" className="text-body-sm text-error">
                    {quoteError}
                  </p>
                ) : quoteLoading || !quoteData ? (
                  <p role="status" className="text-body-sm text-on-surface-variant">
                    Calculating totals…
                  </p>
                ) : (
                  <>
                    <div className="flex justify-between text-body-md text-on-surface-variant">
                      <span>Subtotal</span>
                      <span className="tabular-nums">{formatMoney(quoteData.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-body-md text-on-surface-variant">
                      <span>Tax ({quoteData.taxBps / 100}%)</span>
                      <span className="tabular-nums">{formatMoney(quoteData.taxAmount)}</span>
                    </div>
                    <div className="flex justify-between text-body-md text-on-surface-variant">
                      <span>Service charge ({quoteData.serviceChargeBps / 100}%)</span>
                      <span className="tabular-nums">{formatMoney(quoteData.serviceCharge)}</span>
                    </div>
                    {quoteData.deliveryFee > 0 ? (
                      <div className="flex justify-between text-body-md text-on-surface-variant">
                        <span>Delivery fee</span>
                        <span className="tabular-nums">{formatMoney(quoteData.deliveryFee)}</span>
                      </div>
                    ) : null}
                    <div className="flex justify-between border-t border-outline pt-2 text-title-lg text-on-surface">
                      <span>Total</span>
                      <span className="text-primary tabular-nums">{formatMoney(quoteData.total)}</span>
                    </div>
                  </>
                )}
              </div>

              {items.length > 0 ? (
                <Button
                  variant="ghost"
                  size="sm"
                  icon="delete_sweep"
                  className="self-start"
                  onClick={() => {
                    clear()
                    show('Bag cleared')
                  }}
                >
                  Clear bag
                </Button>
              ) : null}
            </Card>

            {placedOrder ? (
              <div className="flex flex-col gap-5 rounded-md border border-outline bg-surface-container-lowest p-6 lg:col-span-7">
                <div className="flex items-start gap-3 rounded-md bg-success-container p-4 text-on-success-container">
                  <Icon name="check_circle" size={22} className="mt-0.5 shrink-0" />
                  <div className="flex flex-col gap-1">
                    <h3 className="text-title-lg">Order placed — {placedOrder.orderNumber}</h3>
                    <p className="text-body-sm">
                      {placedOrder.type === 'delivery'
                        ? 'Delivery'
                        : `Dine-In · Table ${placedOrder.table?.number ?? '—'}`}{' '}
                      · {formatMoney(placedOrder.total)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-base border border-outline bg-surface p-4">
                    <p className="font-label text-label-sm tracking-wider text-on-surface-variant uppercase">
                      Payment
                    </p>
                    <p className="mt-1 text-title-sm text-on-surface">
                      {PAYMENT_STATUS_META[placedOrder.payment.status]?.label ??
                        placedOrder.payment.status}
                      {' · '}
                      {placedOrder.payment.method}
                    </p>
                    {placedOrder.payment.transactionId ? (
                      <p className="mt-1 text-body-sm break-all text-on-surface-variant">
                        Ref: {placedOrder.payment.transactionId}
                      </p>
                    ) : (
                      <p className="mt-1 text-body-sm text-on-surface-variant">
                        Pay when you receive your order.
                      </p>
                    )}
                  </div>
                  <div className="rounded-base border border-outline bg-surface p-4">
                    <p className="font-label text-label-sm tracking-wider text-on-surface-variant uppercase">
                      Status
                    </p>
                    <p className="mt-1 text-title-sm text-on-surface">{placedOrder.status}</p>
                    <p className="mt-1 text-body-sm text-on-surface-variant">
                      {placedOrder.items
                        .map((item) => `${item.quantity}x ${item.name}`)
                        .join(', ')}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Link to="/my-orders">
                    <Button variant="outline">Track in My Orders</Button>
                  </Link>
                  <Button variant="ghost" onClick={() => setPlacedOrder(null)}>
                    Place another order
                  </Button>
                </div>
              </div>
            ) : !accessToken ? (
              <div className="flex flex-col items-start gap-4 rounded-md border border-outline bg-surface-container-lowest p-6 lg:col-span-7">
                <span className="flex size-11 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
                  <Icon name="lock" size={22} />
                </span>
                <div className="flex flex-col gap-1">
                  <h3 className="text-title-lg text-on-surface">Sign in to place your order</h3>
                  <p className="text-body-md text-on-surface-variant">
                    Orders are placed from your account so you can track them in My Orders. Your
                    bag stays saved while you sign in or create an account.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Link to="/signin" state={{ from: '/menu#checkout' }}>
                    <Button icon="login">Sign in</Button>
                  </Link>
                  <Link to="/signup" state={{ from: '/menu#checkout' }}>
                    <Button variant="outline">Create account</Button>
                  </Link>
                </div>
              </div>
            ) : (
              <form
                onSubmit={placeOrder}
                className="flex flex-col gap-5 rounded-md border border-outline bg-surface-container-lowest p-6 lg:col-span-7"
              >
                <h3 className="border-b border-outline pb-3 text-title-lg text-on-surface">
                  Order &amp; Payment Details
                </h3>

                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-1 font-label text-label-md text-on-surface">
                    Order Type
                  </legend>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {ORDER_TYPE_OPTIONS.map((option) => (
                      <label
                        key={option.value}
                        className={cn(
                          'flex cursor-pointer items-center gap-2.5 rounded-base border p-3 transition-colors motion-state',
                          orderType === option.value
                            ? 'border-primary bg-primary-container/50'
                            : 'border-outline bg-surface',
                        )}
                      >
                        <input
                          type="radio"
                          name="order-type"
                          value={option.value}
                          checked={orderType === option.value}
                          onChange={() => {
                            setOrderType(option.value)
                            setOrderError(null)
                          }}
                          className="size-4 accent-primary"
                        />
                        <span className="font-label text-label-md text-on-surface">
                          {option.label}
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                {orderType === 'dine-in' ? (
                  <>
                    {reservationsLoading ? (
                      <p role="status" className="text-body-sm text-on-surface-variant">
                        Loading your reservations…
                      </p>
                    ) : eligibleReservations.length === 0 ? (
                      <div className="rounded-base border border-outline bg-surface p-4 text-body-sm text-on-surface-variant">
                        You have no confirmed table reservation yet.{' '}
                        <Link
                          to="/my-orders#reservations"
                          className="font-label text-primary hover:underline"
                        >
                          Reserve a table
                        </Link>
                        .
                      </div>
                    ) : (
                      <Field id="checkout-reservation" label="Your Reservation" required>
                        {(props) => (
                          <Select
                            {...props}
                            value={selectedReservationId}
                            onChange={(event) => setReservationId(event.target.value)}
                          >
                            {eligibleReservations.map((reservation) => (
                              <option key={reservation.id} value={reservation.id}>
                                Table {reservation.table?.number ?? '—'} ·{' '}
                                {formatReservationDateTime(reservation.startsAt)} ·{' '}
                                {reservation.guests}{' '}
                                {reservation.guests === 1 ? 'guest' : 'guests'}
                              </option>
                            ))}
                          </Select>
                        )}
                      </Field>
                    )}
                  </>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field id="delivery-street" label="Street Address" required className="sm:col-span-2">
                      {(props) => (
                        <Input
                          {...props}
                          name="street"
                          value={delivery.street}
                          onChange={(event) => updateField(setDelivery, 'street', event.target.value)}
                          placeholder="742 Evergreen Terrace"
                          autoComplete="street-address"
                          required
                        />
                      )}
                    </Field>
                    <Field id="delivery-city" label="City" required>
                      {(props) => (
                        <Input
                          {...props}
                          name="city"
                          value={delivery.city}
                          onChange={(event) => updateField(setDelivery, 'city', event.target.value)}
                          placeholder="Portland"
                          autoComplete="address-level2"
                          required
                        />
                      )}
                    </Field>
                    <Field id="delivery-area" label="Area / Apt (optional)">
                      {(props) => (
                        <Input
                          {...props}
                          name="area"
                          value={delivery.area}
                          onChange={(event) => updateField(setDelivery, 'area', event.target.value)}
                          placeholder="Suite 100"
                        />
                      )}
                    </Field>
                    <Field id="delivery-note" label="Delivery note (optional)" className="sm:col-span-2">
                      {(props) => (
                        <Input
                          {...props}
                          name="note"
                          value={delivery.note}
                          onChange={(event) => updateField(setDelivery, 'note', event.target.value)}
                          placeholder="Gate code, leave at door…"
                          maxLength={200}
                        />
                      )}
                    </Field>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field id="checkout-name" label="Full Name" required>
                    {(props) => (
                      <Input
                        {...props}
                        name="name"
                        value={nameValue}
                        onChange={(event) => updateField(setContact, 'name', event.target.value)}
                        autoComplete="name"
                        placeholder="Elena Rostova"
                        required
                      />
                    )}
                  </Field>
                  <Field id="checkout-phone" label="Phone Number" required>
                    {(props) => (
                      <Input
                        {...props}
                        name="phone"
                        type="tel"
                        value={phoneValue}
                        onChange={(event) => updateField(setContact, 'phone', event.target.value)}
                        autoComplete="tel"
                        placeholder="+1 (555) 234-8910"
                        required
                      />
                    )}
                  </Field>
                  <Field id="checkout-email" label="Email (optional)" className="sm:col-span-2">
                    {(props) => (
                      <Input
                        {...props}
                        name="email"
                        type="email"
                        value={emailValue}
                        onChange={(event) => updateField(setContact, 'email', event.target.value)}
                        autoComplete="email"
                        placeholder="you@example.com"
                      />
                    )}
                  </Field>
                </div>

                <Field id="checkout-payment" label="Payment Method">
                  {(props) => (
                    <Select
                      {...props}
                      name="payment"
                      value={paymentMethod}
                      onChange={(event) => {
                        setPaymentMethod(event.target.value)
                        setOrderError(null)
                      }}
                    >
                      {PAYMENT_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>

                {paymentMethod === 'card' ? (
                  <div className="flex flex-col gap-4 rounded-base border border-outline bg-surface p-4">
                    <p className="text-body-sm text-on-surface-variant">{FAKE_CARD_HINT}</p>
                    <Field id="card-name" label="Cardholder Name" required>
                      {(props) => (
                        <Input
                          {...props}
                          name="cardholderName"
                          value={card.cardholderName || nameValue}
                          onChange={(event) =>
                            updateField(setCard, 'cardholderName', event.target.value)
                          }
                          placeholder="Name on card"
                          autoComplete="cc-name"
                          required
                        />
                      )}
                    </Field>
                    <Field id="card-number" label="Card Number" required>
                      {(props) => (
                        <Input
                          {...props}
                          name="cardNumber"
                          value={card.cardNumber}
                          onChange={(event) =>
                            updateField(
                              setCard,
                              'cardNumber',
                              formatCardNumberInput(event.target.value),
                            )
                          }
                          placeholder="4242 4242 4242 4242"
                          inputMode="numeric"
                          autoComplete="cc-number"
                          maxLength={23}
                          required
                        />
                      )}
                    </Field>
                    <div className="grid grid-cols-2 gap-4">
                      <Field id="card-expiry" label="Expiry (MM/YY)" required>
                        {(props) => (
                          <Input
                            {...props}
                            name="expiry"
                            value={card.expiry}
                            onChange={(event) =>
                              updateField(setCard, 'expiry', formatExpiryInput(event.target.value))
                            }
                            placeholder="12/30"
                            inputMode="numeric"
                            autoComplete="cc-exp"
                            maxLength={5}
                            required
                          />
                        )}
                      </Field>
                      <Field id="card-cvc" label="CVC" required>
                        {(props) => (
                          <Input
                            {...props}
                            name="cvc"
                            value={card.cvc}
                            onChange={(event) =>
                              updateField(
                                setCard,
                                'cvc',
                                event.target.value.replace(/\D/g, '').slice(0, 4),
                              )
                            }
                            placeholder="123"
                            inputMode="numeric"
                            autoComplete="cc-csc"
                            maxLength={4}
                            required
                          />
                        )}
                      </Field>
                    </div>
                  </div>
                ) : paymentMethod === 'online' ? (
                  <p className="rounded-base border border-outline bg-surface p-4 text-body-sm text-on-surface-variant">
                    Fake online payment — always succeeds and is marked paid instantly.
                  </p>
                ) : (
                  <p className="rounded-base border border-outline bg-surface p-4 text-body-sm text-on-surface-variant">
                    {orderType === 'dine-in'
                      ? 'Pay at the restaurant when you finish your meal.'
                      : 'Pay cash when your delivery arrives.'}
                  </p>
                )}

                {orderError ? (
                  <p
                    role="alert"
                    className="rounded-base border border-error/30 bg-error-container px-4 py-3 text-body-sm text-on-error-container"
                  >
                    {orderError}
                  </p>
                ) : null}

                <Button
                  type="submit"
                  className="w-full"
                  disabled={
                    items.length === 0 ||
                    !quoteData ||
                    submitting ||
                    !accessToken ||
                    (orderType === 'dine-in' && !selectedReservationId)
                  }
                  aria-busy={submitting}
                >
                  {submitting
                    ? paymentMethod === 'cash'
                      ? 'Placing order…'
                      : 'Processing payment…'
                    : `Place Order${quoteData ? ` · ${formatMoney(quoteData.total)}` : ''}`}
                </Button>
              </form>
            )}
          </div>
        </div>
      </section>

      {detailDish ? (
        <DishDetailDialog
          key={detailDish.id}
          dish={detailDish}
          onClose={closeDetail}
          onAdd={addCustomized}
        />
      ) : null}

      <Toast message={message} onDismiss={dismiss} />
    </>
  )
}

function DishDetailDialog({ dish, onClose, onAdd }) {
  const [qty, setQty] = useState(1)
  const [size, setSize] = useState(PORTION_OPTIONS[0].value)
  const [extras, setExtras] = useState([])

  const sizeOption = PORTION_OPTIONS.find((option) => option.value === size) ?? PORTION_OPTIONS[0]
  const extraTotal = CUSTOMIZATION_OPTIONS.filter((option) => extras.includes(option.id)).reduce(
    (sum, option) => sum + option.price,
    0,
  )
  const unitPrice = dish.price + sizeOption.extra + extraTotal

  function toggleExtra(id) {
    setExtras((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    )
  }

  function submit() {
    const options = [
      ...(size === 'large' ? [sizeOption.label] : []),
      ...CUSTOMIZATION_OPTIONS.filter((option) => extras.includes(option.id)).map(
        (option) => option.label,
      ),
    ]

    onAdd(dish, { qty, unitPrice, options, portion: size, extras })
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={dish.name}
      description={`${dish.category} · ${formatMoney(dish.price)} base price`}
      size="lg"
      footer={
        <>
          <QuantityStepper value={qty} onChange={setQty} label={dish.name} min={1} className="mr-auto" />
          <Button onClick={submit}>Add to Cart · {formatMoney(unitPrice * qty)}</Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        {dish.imageUrl ? (
          <img
            src={dish.imageUrl}
            alt={dish.name}
            className="h-48 w-full rounded-base object-cover"
          />
        ) : null}
        <p className="text-body-md text-on-surface-variant">{dish.description}</p>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-label text-label-md text-on-surface">Portion / Size</legend>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {PORTION_OPTIONS.map((option) => (
              <label
                key={option.value}
                className={cn(
                  'flex cursor-pointer items-center justify-between gap-2 rounded-base border p-3 transition-colors motion-state',
                  size === option.value
                    ? 'border-primary bg-primary-container/40'
                    : 'border-outline',
                )}
              >
                <span className="flex items-center gap-2 font-label text-label-md text-on-surface">
                  <input
                    type="radio"
                    name="detail-portion"
                    value={option.value}
                    checked={size === option.value}
                    onChange={() => setSize(option.value)}
                    className="size-4 accent-primary"
                  />
                  {option.label}
                </span>
                <span
                  className={cn(
                    'text-body-sm tabular-nums',
                    option.extra > 0 ? 'text-primary' : 'text-on-surface-variant',
                  )}
                >
                  {option.hint}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-label text-label-md text-on-surface">Customizations</legend>
          <div className="flex flex-col gap-2">
            {CUSTOMIZATION_OPTIONS.map((option) => (
              <label
                key={option.id}
                className="flex items-center justify-between gap-3 text-body-sm text-on-surface"
              >
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={extras.includes(option.id)}
                    onChange={() => toggleExtra(option.id)}
                    className="size-4 rounded-sm accent-primary"
                  />
                  {option.label}
                </span>
                {option.price > 0 ? (
                  <span className="text-primary tabular-nums">+{formatMoney(option.price)}</span>
                ) : null}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </Modal>
  )
}
