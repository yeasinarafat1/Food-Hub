import { useMemo, useState } from 'react'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Card } from '../../components/ui/Card.jsx'
import { Checkbox, Field, Input, Select, Textarea } from '../../components/ui/Form.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { IconButton } from '../../components/ui/IconButton.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { PageHeader, SearchField } from '../../components/ui/PageHeader.jsx'
import { EmptyState } from '../../components/ui/StatCard.jsx'
import { Toast } from '../../components/ui/Toast.jsx'
import { ViewToggle } from '../../components/ui/ViewToggle.jsx'
import { useToast } from '../../hooks/useToast.js'
import { cn } from '../../lib/cn.js'
import { formatMoney } from '../../lib/format.js'
import { CATEGORY_ICONS, FOOD_ITEMS, MENU_CATEGORY_NAMES } from '../../data/foodMenu.js'

function Availability({ available }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-label text-label-sm whitespace-nowrap',
        available ? 'text-on-secondary-container' : 'text-on-error-container',
      )}
    >
      <span aria-hidden="true" className={cn('size-2 rounded-full', available ? 'bg-secondary' : 'bg-error')} />
      {available ? 'Available' : 'Out of Stock'}
    </span>
  )
}

function Price({ price, discount }) {
  if (!discount) {
    return <span className="text-title-md text-primary tabular-nums">{formatMoney(price)}</span>
  }

  return (
    <span className="flex items-baseline gap-1.5">
      <span className="text-title-md text-primary tabular-nums">{formatMoney(discount)}</span>
      <span className="text-body-sm text-on-surface-variant line-through tabular-nums">
        {formatMoney(price)}
      </span>
    </span>
  )
}

export function FoodMenuPage() {
  const [items, setItems] = useState(FOOD_ITEMS)
  const [category, setCategory] = useState('All')
  const [query, setQuery] = useState('')
  const [view, setView] = useState('grid')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [formKey, setFormKey] = useState(0)
  const { message, show, dismiss } = useToast()

  const categories = useMemo(
    () => [
      { value: 'All', label: 'All Items', count: items.length },
      ...MENU_CATEGORY_NAMES.map((name) => ({
        value: name,
        label: name,
        count: items.filter((item) => item.category === name).length,
      })),
    ],
    [items],
  )

  const visibleItems = useMemo(() => {
    const term = query.trim().toLowerCase()

    return items.filter((item) => {
      const matchesCategory = category === 'All' || item.category === category
      const matchesQuery = !term || item.name.toLowerCase().includes(term)
      return matchesCategory && matchesQuery
    })
  }, [items, category, query])

  function openAddForm() {
    setEditing(null)
    setFormKey((key) => key + 1)
    setFormOpen(true)
  }

  function openEditForm(item) {
    setEditing(item)
    setFormKey((key) => key + 1)
    setFormOpen(true)
  }

  function handleSubmit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get('name') ?? '').trim()
    if (!name) return

    const discountValue = String(data.get('discount') ?? '').trim()
    const nextItem = {
      name,
      description: String(data.get('description') ?? '').trim(),
      category: String(data.get('category') ?? MENU_CATEGORY_NAMES[0]),
      price: Number(data.get('price')) || 0,
      discount: discountValue ? Number(discountValue) : null,
      available: data.get('available') === 'on',
      featured: data.get('featured') === 'on',
    }

    if (editing) {
      setItems((current) =>
        current.map((item) => (item.id === editing.id ? { ...item, ...nextItem } : item)),
      )
      show(`${name} updated in the demo menu`)
    } else {
      setItems((current) => [{ id: Date.now(), ...nextItem }, ...current])
      show(`${name} added to the demo menu`)
    }

    setFormOpen(false)
  }

  function confirmDelete() {
    if (!deleting) return

    setItems((current) => current.filter((item) => item.id !== deleting.id))
    show(`${deleting.name} removed from the demo menu`)
    setDeleting(null)
  }

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Restaurant Management' }, { label: 'Food Menu' }]}
        title="Food Menu"
        description="Manage dishes, pricing, availability, and featured items across your restaurant menu."
        actions={
          <Button icon="add" onClick={openAddForm}>
            Add Food Item
          </Button>
        }
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <aside
          aria-label="Menu categories"
          className="flex flex-row gap-1 overflow-x-auto rounded-md border border-outline bg-surface-container-lowest p-3 shadow-card lg:col-span-3 lg:flex-col"
        >
          {categories.map((option) => {
            const active = option.value === category

            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(option.value)}
                className={cn(
                  'flex shrink-0 items-center justify-between gap-4 rounded-base px-3 py-2.5 font-label text-label-lg transition-colors motion-state',
                  'focus-visible:ring-2 focus-visible:ring-primary',
                  active
                    ? 'bg-primary-container text-on-primary-container'
                    : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface',
                )}
              >
                <span>{option.label}</span>
                <span className="text-label-md tabular-nums">{option.count}</span>
              </button>
            )
          })}
        </aside>

        <div className="flex flex-col gap-4 lg:col-span-9">
          <Card className="flex flex-wrap items-center justify-between gap-3 p-3.5">
            <SearchField
              id="menu-search"
              label="Search food items"
              placeholder="Search food items…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="min-w-[220px] flex-1"
            />
            <ViewToggle value={view} onChange={setView} label="Menu view mode" />
          </Card>

          {visibleItems.length === 0 ? (
            <EmptyState
              icon="search_off"
              title="No dishes found"
              description="Try another category or search term."
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setCategory('All')
                    setQuery('')
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : view === 'grid' ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {visibleItems.map((item) => (
                <article
                  key={item.id}
                  className="flex h-full flex-col justify-between overflow-hidden rounded-md border border-outline bg-surface-container-lowest shadow-card"
                >
                  <div>
                    <div className="relative flex h-32 items-center justify-center bg-surface-container-low">
                      <Icon
                        name={CATEGORY_ICONS[item.category] ?? 'restaurant_menu'}
                        size={42}
                        className="text-primary/35"
                      />
                      {item.featured ? (
                        <span className="absolute top-3 left-3 rounded-full border border-outline bg-surface-container-lowest px-2.5 py-1 font-label text-label-sm text-primary shadow-card">
                          Featured
                        </span>
                      ) : null}
                    </div>
                    <div className="flex flex-col gap-1.5 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="text-title-md text-on-surface">{item.name}</h2>
                        <span className="shrink-0">
                          <Price price={item.price} discount={item.discount} />
                        </span>
                      </div>
                      <p className="text-body-sm text-on-surface-variant">{item.category}</p>
                    </div>
                  </div>

                  <footer className="flex items-center justify-between gap-2 border-t border-outline px-4 py-3">
                    <Availability available={item.available} />
                    <span className="flex items-center gap-1.5">
                      <IconButton
                        icon="edit"
                        label={`Edit ${item.name}`}
                        size="sm"
                        onClick={() => openEditForm(item)}
                      />
                      <IconButton
                        icon="delete"
                        label={`Delete ${item.name}`}
                        variant="danger"
                        size="sm"
                        onClick={() => setDeleting(item)}
                      />
                    </span>
                  </footer>
                </article>
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {visibleItems.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-outline bg-surface-container-lowest p-4 shadow-card"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-base bg-primary-container text-on-primary-container">
                      <Icon name={CATEGORY_ICONS[item.category] ?? 'restaurant_menu'} size={24} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-title-md text-on-surface">{item.name}</h2>
                        {item.featured ? <Badge tone="primary">Featured</Badge> : null}
                      </div>
                      <p className="text-body-sm text-on-surface-variant">{item.category}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-5">
                    <Price price={item.price} discount={item.discount} />
                    <Availability available={item.available} />
                    <span className="flex items-center gap-1.5">
                      <IconButton
                        icon="edit"
                        label={`Edit ${item.name}`}
                        size="sm"
                        onClick={() => openEditForm(item)}
                      />
                      <IconButton
                        icon="delete"
                        label={`Delete ${item.name}`}
                        variant="danger"
                        size="sm"
                        onClick={() => setDeleting(item)}
                      />
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit Food Item' : 'Add Food Item'}
        description="Demo form — nothing is saved to the server."
        footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="food-form">
              {editing ? 'Save changes' : 'Save Food Item'}
            </Button>
          </>
        }
      >
        <form id="food-form" key={formKey} onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Field id="food-name" label="Food name" required>
            {(props) => (
              <Input
                {...props}
                name="name"
                defaultValue={editing?.name ?? ''}
                placeholder="e.g. Truffle Mushroom Burger"
                required
              />
            )}
          </Field>

          <Field id="food-description" label="Description" hint="Shown on the menu and receipts.">
            {(props) => (
              <Textarea
                {...props}
                name="description"
                rows={2}
                defaultValue={editing?.description ?? ''}
                placeholder="Ingredients and preparation details…"
              />
            )}
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field id="food-category" label="Category" required>
              {(props) => (
                <Select {...props} name="category" defaultValue={editing?.category ?? MENU_CATEGORY_NAMES[0]}>
                  {MENU_CATEGORY_NAMES.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>

            <Field id="food-price" label="Price ($)" required>
              {(props) => (
                <Input
                  {...props}
                  name="price"
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={editing?.price ?? ''}
                  placeholder="14.50"
                  required
                />
              )}
            </Field>

            <Field id="food-discount" label="Discount ($)" hint="Leave blank for none.">
              {(props) => (
                <Input
                  {...props}
                  name="discount"
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={editing?.discount ?? ''}
                  placeholder="Optional"
                />
              )}
            </Field>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <Checkbox
              id="food-available"
              name="available"
              label="Available for ordering"
              defaultChecked={editing ? editing.available : true}
            />
            <Checkbox
              id="food-featured"
              name="featured"
              label="Featured dish"
              defaultChecked={editing ? editing.featured : false}
            />
          </div>

          <p className="rounded-base border border-dashed border-outline-variant bg-surface px-4 py-3 text-body-sm text-on-surface-variant">
            Photo upload arrives with the data layer. Demo dishes use a category icon instead.
          </p>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete food item?"
        description={deleting ? `Remove "${deleting.name}" from the demo menu? This cannot be undone.` : undefined}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button variant="danger" icon="delete" onClick={confirmDelete}>
              Delete Item
            </Button>
          </>
        }
      />

      <Toast message={message} onDismiss={dismiss} />
    </>
  )
}
