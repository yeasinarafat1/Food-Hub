import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Checkbox, Field, Input, Select, Textarea } from '../../components/ui/Form.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { IconButton } from '../../components/ui/IconButton.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { PageHeader, SearchField } from '../../components/ui/PageHeader.jsx'
import { EmptyState } from '../../components/ui/StatCard.jsx'
import { Toast } from '../../components/ui/Toast.jsx'
import { ViewToggle } from '../../components/ui/ViewToggle.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useToast } from '../../hooks/useToast.js'
import { cn } from '../../lib/cn.js'
import { amountToPoisha, formatMoney } from '../../lib/format.js'
import { categoryService } from '../../services/category.js'
import { menuService } from '../../services/menu.js'

const WRITE_ROLES = ['manager', 'admin']
const ACCEPTED_IMAGES = 'image/jpeg,image/png,image/webp'

function errorMessage(error) {
  if (error?.errors?.length) {
    return error.errors.map((issue) => issue.message).join(' ')
  }
  return error?.message ?? 'Something went wrong. Please try again.'
}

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
  const { accessToken, user } = useAuth()
  const { message, show, dismiss } = useToast()
  const canWrite = WRITE_ROLES.includes(user?.role)

  const [items, setItems] = useState([])
  const [categories, setCategories] = useState([])
  const [category, setCategory] = useState('All')
  const [query, setQuery] = useState('')
  const [view, setView] = useState('grid')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [formKey, setFormKey] = useState(0)
  const [formError, setFormError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [removeImage, setRemoveImage] = useState(false)
  const [deleting, setDeleting] = useState(null)
  const [deletingBusy, setDeletingBusy] = useState(false)

  useEffect(() => {
    if (!accessToken) return undefined
    let cancelled = false

    Promise.all([
      menuService.listManageFoodItems({ page: 1, limit: 100 }, accessToken),
      categoryService.listManageCategories({ page: 1, limit: 100 }, accessToken),
    ])
      .then(([itemsData, categoriesData]) => {
        if (cancelled) return
        setItems(itemsData.items)
        setCategories(categoriesData.categories)
      })
      .catch((loadError) => {
        if (cancelled) return
        setError(errorMessage(loadError))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [accessToken, reloadKey])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const categoryChips = useMemo(
    () => [
      { value: 'All', label: 'All Items', count: items.length },
      ...categories.map((option) => ({
        value: option.id,
        label: option.name,
        count: items.filter((item) => item.categoryId === option.id).length,
      })),
    ],
    [categories, items],
  )

  const visibleItems = useMemo(() => {
    const term = query.trim().toLowerCase()

    return items.filter((item) => {
      const matchesCategory = category === 'All' || item.categoryId === category
      const matchesQuery =
        !term ||
        item.name.toLowerCase().includes(term) ||
        item.description.toLowerCase().includes(term)
      return matchesCategory && matchesQuery
    })
  }, [items, category, query])

  function reloadMenu() {
    setError(null)
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  function retry() {
    reloadMenu()
  }

  function resetPreview() {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(null)
  }

  function openAddForm() {
    setEditing(null)
    setFormError(null)
    setRemoveImage(false)
    resetPreview()
    setFormKey((key) => key + 1)
    setFormOpen(true)
  }

  function openEditForm(item) {
    setEditing(item)
    setFormError(null)
    setRemoveImage(false)
    resetPreview()
    setFormKey((key) => key + 1)
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setEditing(null)
    setFormError(null)
    setRemoveImage(false)
    resetPreview()
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0]
    setRemoveImage(false)
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(file ? URL.createObjectURL(file) : null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return

    const data = new FormData(event.currentTarget)
    const name = String(data.get('name') ?? '').trim()
    if (!name) return

    const payload = new FormData()
    payload.append('name', name)
    payload.append('description', String(data.get('description') ?? '').trim())
    payload.append('category', String(data.get('category') ?? ''))
    payload.append('price', String(amountToPoisha(Number(data.get('price')) || 0)))
    const discountValue = String(data.get('discount') ?? '').trim()
    payload.append(
      'discountPrice',
      discountValue === '' ? '' : String(amountToPoisha(Number(discountValue) || 0)),
    )
    payload.append('available', data.get('available') === 'on' ? 'true' : 'false')
    payload.append('featured', data.get('featured') === 'on' ? 'true' : 'false')

    const imageEntry = data.get('image')
    if (imageEntry instanceof File && imageEntry.size > 0) {
      payload.append('image', imageEntry)
    }
    if (editing && removeImage) {
      payload.append('removeImage', 'true')
    }

    setSubmitting(true)
    setFormError(null)

    try {
      if (editing) {
        const result = await menuService.updateFoodItem(editing.id, payload, accessToken)
        show(`${result.item.name} updated`)
      } else {
        const result = await menuService.createFoodItem(payload, accessToken)
        show(`${result.item.name} added to the menu`)
        setCategory('All')
      }
      closeForm()
      reloadMenu()
    } catch (submitError) {
      setFormError(errorMessage(submitError))
    } finally {
      setSubmitting(false)
    }
  }

  async function confirmDelete() {
    if (!deleting || deletingBusy) return
    setDeletingBusy(true)

    try {
      await menuService.deleteFoodItem(deleting.id, accessToken)
      show(`${deleting.name} removed from the menu`)
      setDeleting(null)
      reloadMenu()
    } catch (deleteError) {
      show(errorMessage(deleteError))
      setDeleting(null)
    } finally {
      setDeletingBusy(false)
    }
  }

  const existingImage = editing?.imageUrl && !previewUrl && !removeImage ? editing.imageUrl : null

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Restaurant Management' }, { label: 'Food Menu' }]}
        title="Food Menu"
        description="Manage dishes, pricing, availability, and featured items across your restaurant menu."
        actions={
          canWrite ? (
            <Button icon="add" onClick={openAddForm}>
              Add Food Item
            </Button>
          ) : (
            <Badge tone="neutral">Read only</Badge>
          )
        }
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <aside
          aria-label="Menu categories"
          className="flex flex-row gap-1 overflow-x-auto rounded-md border border-outline bg-surface-container-lowest p-3 shadow-card lg:col-span-3 lg:flex-col"
        >
          {categoryChips.map((option) => {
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

        <div className="flex min-w-0 flex-col gap-4 lg:col-span-9">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-outline bg-surface-container-lowest p-3.5 shadow-card">
            <SearchField
              id="menu-search"
              label="Search food items"
              placeholder="Search food items…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="min-w-[220px] flex-1"
            />
            <ViewToggle value={view} onChange={setView} label="Menu view mode" />
          </div>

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
                <Button variant="outline" size="sm" onClick={retry}>
                  Try again
                </Button>
              }
            />
          ) : visibleItems.length === 0 ? (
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
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Icon name={item.icon} size={42} className="text-primary/35" />
                      )}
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
                    {canWrite ? (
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
                    ) : null}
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
                    <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-base bg-primary-container text-on-primary-container">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          loading="lazy"
                          className="size-full object-cover"
                        />
                      ) : (
                        <Icon name={item.icon} size={24} />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-title-md text-on-surface">{item.name}</h2>
                        {item.featured ? <Badge tone="primary">Featured</Badge> : null}
                      </div>
                      <p className="text-body-sm text-on-surface-variant">{item.category}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-4">
                    <Price price={item.price} discount={item.discount} />
                    <Availability available={item.available} />
                    {canWrite ? (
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
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? 'Edit Food Item' : 'Add Food Item'}
        description="Prices are entered in BDT (৳) and saved in poisha on the server."
        footer={
          <>
            <Button variant="ghost" onClick={closeForm}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="food-form"
              disabled={submitting || categories.length === 0}
              aria-busy={submitting}
            >
              {submitting ? 'Saving…' : editing ? 'Save changes' : 'Save Food Item'}
            </Button>
          </>
        }
      >
        <form id="food-form" key={formKey} onSubmit={handleSubmit} className="flex flex-col gap-4">
          {formError ? (
            <p
              role="alert"
              className="rounded-base border border-error/30 bg-error-container px-4 py-3 text-body-sm text-on-error-container"
            >
              {formError}
            </p>
          ) : null}

          {categories.length === 0 ? (
            <p className="rounded-base border border-dashed border-outline-variant bg-surface px-4 py-3 text-body-sm text-on-surface-variant">
              Add a category first from{' '}
              <Link to="/admin/categories" className="font-label text-primary hover:underline">
                Menu Categories
              </Link>
              .
            </p>
          ) : null}

          <Field id="food-name" label="Food name" required>
            {(props) => (
              <Input
                {...props}
                name="name"
                defaultValue={editing?.name ?? ''}
                placeholder="e.g. Truffle Mushroom Burger"
                minLength={2}
                maxLength={100}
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
                maxLength={500}
              />
            )}
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field id="food-category" label="Category" required>
              {(props) => (
                <Select
                  {...props}
                  name="category"
                  defaultValue={editing?.categoryId ?? categories[0]?.id ?? ''}
                  required
                >
                  {categories.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>

            <Field id="food-price" label="Price (৳)" required>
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

            <Field id="food-discount" label="Discount (৳)" hint="Leave blank for none.">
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

          <fieldset className="flex flex-col gap-2">
            <legend className="font-label text-label-lg text-on-surface">Dish photo</legend>
            {previewUrl || existingImage ? (
              <div className="overflow-hidden rounded-base border border-outline">
                <img
                  src={previewUrl ?? existingImage}
                  alt="Dish preview"
                  className="h-36 w-full object-cover"
                />
              </div>
            ) : null}
            <Input
              id="food-image"
              name="image"
              type="file"
              accept={ACCEPTED_IMAGES}
              onChange={handleFileChange}
              className="file:mr-3 file:rounded-base file:border-0 file:bg-primary-container file:px-3 file:py-1.5 file:font-label file:text-label-md file:text-on-primary-container"
            />
            <p className="text-body-sm text-on-surface-variant">
              JPEG, PNG or WebP, up to 5 MB. Leave empty to keep the current image.
            </p>
            {editing?.imageUrl && !previewUrl ? (
              <Checkbox
                id="food-remove-image"
                name="removeImage"
                label="Remove current image"
                checked={removeImage}
                onChange={(event) => setRemoveImage(event.target.checked)}
              />
            ) : null}
          </fieldset>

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
        </form>
      </Modal>

      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete food item?"
        description={deleting ? `Remove "${deleting.name}" from the menu? This cannot be undone.` : undefined}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button variant="danger" icon="delete" disabled={deletingBusy} onClick={confirmDelete}>
              {deletingBusy ? 'Deleting…' : 'Delete Item'}
            </Button>
          </>
        }
      />

      <Toast message={message} onDismiss={dismiss} />
    </>
  )
}
