import { useEffect, useState } from 'react'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Checkbox, Field, Input, Select } from '../../components/ui/Form.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { IconButton } from '../../components/ui/IconButton.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { PageHeader, SearchField } from '../../components/ui/PageHeader.jsx'
import { EmptyState } from '../../components/ui/StatCard.jsx'
import { Table, TableCard, TBody, Td, Th, THead, Tr } from '../../components/ui/Table.jsx'
import { Pagination } from '../../components/ui/Tabs.jsx'
import { Toast } from '../../components/ui/Toast.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useToast } from '../../hooks/useToast.js'
import { categoryService } from '../../services/category.js'

const PAGE_SIZE = 10
const WRITE_ROLES = ['manager', 'admin']
const ICON_OPTIONS = [
  { value: 'restaurant_menu', label: 'General' },
  { value: 'lunch_dining', label: 'Burgers & Fast Food' },
  { value: 'local_pizza', label: 'Pizza' },
  { value: 'dinner_dining', label: 'Pasta & Mains' },
  { value: 'ramen_dining', label: 'Noodles' },
  { value: 'set_meal', label: 'Rice Meals' },
  { value: 'local_cafe', label: 'Drinks' },
  { value: 'cake', label: 'Desserts' },
  { value: 'nutrition', label: 'Salads' },
]

function errorMessage(error) {
  if (error?.errors?.length) {
    return error.errors.map((issue) => issue.message).join(' ')
  }
  return error?.message ?? 'Something went wrong. Please try again.'
}

export function CategoriesPage() {
  const { accessToken, user } = useAuth()
  const { message, show, dismiss } = useToast()
  const canWrite = WRITE_ROLES.includes(user?.role)

  const [categories, setCategories] = useState([])
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 })
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState(null)
  const [togglingId, setTogglingId] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [deletingBusy, setDeletingBusy] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = query.trim()
      if (next === search) return
      setError(null)
      setLoading(true)
      setSearch(next)
      setPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [query, search])

  useEffect(() => {
    if (!accessToken) return undefined
    let cancelled = false

    categoryService
      .listManageCategories({ page, limit: PAGE_SIZE, search: search || undefined }, accessToken)
      .then((data) => {
        if (cancelled) return
        setCategories(data.categories)
        setPagination(data.pagination)
      })
      .catch((loadError) => {
        if (cancelled) return
        setError(loadError.message ?? 'Could not load categories.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [accessToken, page, search, reloadKey])

  function reloadFromStart() {
    setError(null)
    setLoading(true)
    setQuery('')
    setSearch('')
    setPage(1)
    setReloadKey((key) => key + 1)
  }

  function changePage(nextPage) {
    if (nextPage === page) return
    setError(null)
    setLoading(true)
    setPage(nextPage)
  }

  function retry() {
    setError(null)
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  function openAddForm() {
    setFormError(null)
    setFormOpen(true)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return

    const data = new FormData(event.currentTarget)
    const name = String(data.get('name') ?? '').trim()
    if (!name) return

    setSubmitting(true)
    setFormError(null)

    try {
      const result = await categoryService.createCategory(
        {
          name,
          description: String(data.get('description') ?? '').trim(),
          icon: String(data.get('icon') ?? 'restaurant_menu'),
          isActive: data.get('isActive') === 'on',
        },
        accessToken,
      )
      setFormOpen(false)
      show(`${result.category.name} added to the menu`)
      reloadFromStart()
    } catch (submitError) {
      setFormError(errorMessage(submitError))
    } finally {
      setSubmitting(false)
    }
  }

  async function toggleCategory(category) {
    if (togglingId) return
    setTogglingId(category.id)

    try {
      const result = await categoryService.updateCategory(
        category.id,
        { isActive: !category.isActive },
        accessToken,
      )
      setCategories((current) =>
        current.map((item) => (item.id === category.id ? result.category : item)),
      )
      show(`${result.category.name} is now ${result.category.isActive ? 'Active' : 'Hidden'}`)
    } catch (actionError) {
      show(errorMessage(actionError))
    } finally {
      setTogglingId(null)
    }
  }

  async function confirmDelete() {
    if (!deleting || deletingBusy) return
    setDeletingBusy(true)

    try {
      await categoryService.deleteCategory(deleting.id, accessToken)
      show(`${deleting.name} deleted`)
      setDeleting(null)
      setError(null)
      setLoading(true)
      if (categories.length === 1 && page > 1) setPage(page - 1)
      setReloadKey((key) => key + 1)
    } catch (deleteError) {
      show(errorMessage(deleteError))
      setDeleting(null)
    } finally {
      setDeletingBusy(false)
    }
  }

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Restaurant Management' }, { label: 'Categories' }]}
        title="Menu Categories"
        description="Organize your menu into clear sections for dine-in and online ordering."
        actions={
          canWrite ? (
            <Button icon="add" onClick={openAddForm}>
              Add Category
            </Button>
          ) : undefined
        }
      />

      <TableCard
        toolbar={
          <>
            <SearchField
              id="category-search"
              label="Search categories"
              placeholder="Search categories…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="sm:max-w-72"
            />
            <p className="text-body-sm text-on-surface-variant tabular-nums">
              Showing {categories.length} of {pagination.total} categories
            </p>
          </>
        }
        footer={
          pagination.totalPages > 1 ? (
            <Pagination page={pagination.page} pageCount={pagination.totalPages} onChange={changePage} />
          ) : null
        }
      >
        {loading ? (
          <p role="status" className="p-6 text-center text-body-md text-on-surface-variant">
            Loading categories…
          </p>
        ) : error ? (
          <div className="p-4 sm:p-5">
            <EmptyState
              icon="cloud_off"
              title="Could not load categories"
              description={error}
              action={
                <Button variant="outline" size="sm" onClick={retry}>
                  Try again
                </Button>
              }
            />
          </div>
        ) : categories.length === 0 ? (
          <div className="p-4 sm:p-5">
            <EmptyState
              icon="category"
              title="No categories found"
              description={
                search
                  ? 'Try a different search term.'
                  : 'Add your first category to start organizing the menu.'
              }
              action={
                search ? (
                  <Button variant="outline" size="sm" onClick={reloadFromStart}>
                    Clear search
                  </Button>
                ) : canWrite ? (
                  <Button variant="outline" size="sm" onClick={openAddForm}>
                    Add Category
                  </Button>
                ) : null
              }
            />
          </div>
        ) : (
          <Table>
            <THead>
              <tr>
                <Th>Category Name</Th>
                <Th>Description</Th>
                <Th className="text-right">Menu Items</Th>
                <Th>Status</Th>
                {canWrite ? <Th className="text-right">Actions</Th> : null}
              </tr>
            </THead>
            <TBody>
              {categories.map((category) => (
                <Tr key={category.id}>
                  <Td label="Category">
                    <span className="flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-base bg-primary-container text-on-primary-container">
                        <Icon name={category.icon} size={18} />
                      </span>
                      <span className="whitespace-nowrap text-title-md text-on-surface">
                        {category.name}
                      </span>
                    </span>
                  </Td>
                  <Td label="Description" className="text-on-surface-variant">
                    {category.description || '—'}
                  </Td>
                  <Td label="Menu Items" className="text-right tabular-nums">
                    {category.itemCount}
                  </Td>
                  <Td label="Status">
                    <Badge tone={category.isActive ? 'success' : 'neutral'} dot>
                      {category.isActive ? 'Active' : 'Hidden'}
                    </Badge>
                  </Td>
                  {canWrite ? (
                    <Td label="Actions" className="text-right">
                      <span className="inline-flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={togglingId === category.id}
                          onClick={() => toggleCategory(category)}
                        >
                          {category.isActive ? 'Hide' : 'Activate'}
                        </Button>
                        {category.itemCount === 0 ? (
                          <IconButton
                            icon="delete"
                            variant="danger"
                            size="sm"
                            label={`Delete ${category.name}`}
                            onClick={() => setDeleting(category)}
                          />
                        ) : null}
                      </span>
                    </Td>
                  ) : null}
                </Tr>
              ))}
            </TBody>
          </Table>
        )}
      </TableCard>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Add Category"
        description="New categories appear in the menu filters right away."
        footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="category-form" disabled={submitting} aria-busy={submitting}>
              {submitting ? 'Saving…' : 'Save Category'}
            </Button>
          </>
        }
      >
        <form id="category-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
          {formError ? (
            <p
              role="alert"
              className="rounded-base border border-error/30 bg-error-container px-4 py-3 text-body-sm text-on-error-container"
            >
              {formError}
            </p>
          ) : null}

          <Field id="category-name" label="Category name" required>
            {(props) => (
              <Input
                {...props}
                name="name"
                placeholder="e.g. Seafood"
                minLength={2}
                maxLength={60}
                required
              />
            )}
          </Field>

          <Field
            id="category-description"
            label="Description"
            hint="Short description for staff and the menu."
          >
            {(props) => (
              <Input
                {...props}
                name="description"
                placeholder="e.g. Fresh catch and shellfish"
                maxLength={200}
              />
            )}
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field id="category-icon" label="Icon">
              {(props) => (
                <Select {...props} name="icon" defaultValue="restaurant_menu">
                  {ICON_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>

            <div className="flex items-end pb-2">
              <Checkbox
                id="category-active"
                name="isActive"
                label="Active on the menu"
                defaultChecked
              />
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete category?"
        description={
          deleting
            ? `${deleting.name} will be removed permanently. Categories with menu items cannot be deleted.`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button variant="danger" icon="delete" disabled={deletingBusy} onClick={confirmDelete}>
              {deletingBusy ? 'Deleting…' : 'Delete Category'}
            </Button>
          </>
        }
      />

      <Toast message={message} onDismiss={dismiss} />
    </>
  )
}
