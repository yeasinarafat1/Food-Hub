import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '../../components/ui/Button.jsx'
import { Card } from '../../components/ui/Card.jsx'
import { CartItem } from '../../components/ui/CartItem.jsx'
import { DishCard } from '../../components/ui/DishCard.jsx'
import { FilterChips } from '../../components/ui/FilterChips.jsx'
import { Field, Input, Select } from '../../components/ui/Form.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { SearchField } from '../../components/ui/PageHeader.jsx'
import { QuantityStepper } from '../../components/ui/QuantityStepper.jsx'
import { EmptyState } from '../../components/ui/StatCard.jsx'
import { Toast } from '../../components/ui/Toast.jsx'
import { useCart } from '../../hooks/useCart.js'
import { useToast } from '../../hooks/useToast.js'
import { cn } from '../../lib/cn.js'
import { formatMoney } from '../../lib/format.js'
import {
  CUSTOMIZATION_OPTIONS,
  DINING_TABLES,
  ORDER_TYPES,
  PAYMENT_METHODS,
  PORTION_OPTIONS,
  TAX_RATE,
} from '../../data/menu.js'
import { categoryService } from '../../services/category.js'
import { menuService } from '../../services/menu.js'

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
  const { items, count, subtotal, tax, total, add, setQty, clear } = useCart()
  const { message, show, dismiss } = useToast()

  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('featured')
  const [orderType, setOrderType] = useState(ORDER_TYPES[0].value)
  const [table, setTable] = useState(DINING_TABLES[0])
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

  function placeOrder(event) {
    event.preventDefault()
    show('Demo only — your order was not placed.')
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
                <div className="flex justify-between text-body-md text-on-surface-variant">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatMoney(subtotal)}</span>
                </div>
                <div className="flex justify-between text-body-md text-on-surface-variant">
                  <span>Tax ({TAX_RATE * 100}%)</span>
                  <span className="tabular-nums">{formatMoney(tax)}</span>
                </div>
                <div className="flex justify-between border-t border-outline pt-2 text-title-lg text-on-surface">
                  <span>Total</span>
                  <span className="text-primary tabular-nums">{formatMoney(total)}</span>
                </div>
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

            <form
              onSubmit={placeOrder}
              className="flex flex-col gap-5 rounded-md border border-outline bg-surface-container-lowest p-6 lg:col-span-7"
            >
              <h3 className="border-b border-outline pb-3 text-title-lg text-on-surface">
                Order &amp; Payment Details
              </h3>

              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 font-label text-label-md text-on-surface">Order Type</legend>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {ORDER_TYPES.map((option) => (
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
                        onChange={() => setOrderType(option.value)}
                        className="size-4 accent-primary"
                      />
                      <span className="font-label text-label-md text-on-surface">{option.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {orderType === 'dine-in' ? (
                <Field id="checkout-table" label="Select Dining Table">
                  {(props) => (
                    <Select
                      {...props}
                      value={table}
                      onChange={(event) => setTable(event.target.value)}
                    >
                      {DINING_TABLES.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>
              ) : null}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field id="checkout-name" label="Full Name" required>
                  {(props) => (
                    <Input
                      {...props}
                      name="name"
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
                      autoComplete="tel"
                      placeholder="+1 (555) 234-8910"
                      required
                    />
                  )}
                </Field>
              </div>

              <Field id="checkout-payment" label="Payment Method">
                {(props) => (
                  <Select {...props} name="payment" defaultValue={PAYMENT_METHODS[0]}>
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method} value={method}>
                        {method}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>

              <Button type="submit" className="w-full" disabled={items.length === 0}>
                Place Order Now
              </Button>
              <p className="text-body-sm text-on-surface-variant">
                Demo checkout — orders are not sent to the server.
              </p>
            </form>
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

    onAdd(dish, { qty, unitPrice, options })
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
