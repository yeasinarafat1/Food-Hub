import { useEffect, useState } from 'react'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Card } from '../../components/ui/Card.jsx'
import { Checkbox, Field, Input, Select } from '../../components/ui/Form.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { IconButton } from '../../components/ui/IconButton.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { PageHeader, SearchField } from '../../components/ui/PageHeader.jsx'
import { EmptyState } from '../../components/ui/StatCard.jsx'
import { Table, TableCard, TBody, Td, Th, THead, Tr } from '../../components/ui/Table.jsx'
import { Pagination, Tabs } from '../../components/ui/Tabs.jsx'
import { Toast } from '../../components/ui/Toast.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useToast } from '../../hooks/useToast.js'
import { cn } from '../../lib/cn.js'
import { formatShortDate } from '../../lib/format.js'
import { ingredientService } from '../../services/ingredient.js'
import { stockService } from '../../services/stock.js'
import {
  COMMON_UNITS,
  STOCK_ADJUST_MODES,
  STOCK_STATUS_FILTERS,
  STOCK_STATUS_META,
  formatQuantity,
} from '../../data/stocks.js'

const PAGE_SIZE = 10

function errorMessage(error) {
  if (error?.errors?.length) {
    return error.errors.map((issue) => issue.message).join(' ')
  }
  return error?.message ?? 'Something went wrong. Please try again.'
}

function SummaryCard({ label, value, icon, iconClassName }) {
  return (
    <Card className="flex items-center justify-between gap-4 p-5">
      <div>
        <p className="text-body-sm text-on-surface-variant">{label}</p>
        <p className="mt-1 text-headline-md text-on-surface tabular-nums">{value}</p>
      </div>
      <span className={cn('flex size-11 shrink-0 items-center justify-center rounded-base', iconClassName)}>
        <Icon name={icon} size={22} />
      </span>
    </Card>
  )
}

export function StocksPage() {
  const { accessToken } = useAuth()
  const { message, show, dismiss } = useToast()

  const [tab, setTab] = useState('stocks')
  const [reloadKey, setReloadKey] = useState(0)

  // Stock levels state
  const [stocks, setStocks] = useState([])
  const [summary, setSummary] = useState({ total: 0, inStock: 0, lowStock: 0, outOfStock: 0 })
  const [stockPagination, setStockPagination] = useState({ page: 1, total: 0, totalPages: 1 })
  const [stockPage, setStockPage] = useState(1)
  const [stockStatus, setStockStatus] = useState('')
  const [stockQuery, setStockQuery] = useState('')
  const [stockSearch, setStockSearch] = useState('')
  const [stockLoading, setStockLoading] = useState(true)
  const [stockError, setStockError] = useState(null)

  // Ingredients catalog state
  const [ingredients, setIngredients] = useState([])
  const [ingPagination, setIngPagination] = useState({ page: 1, total: 0, totalPages: 1 })
  const [ingPage, setIngPage] = useState(1)
  const [ingQuery, setIngQuery] = useState('')
  const [ingSearch, setIngSearch] = useState('')
  const [ingLoading, setIngLoading] = useState(true)
  const [ingError, setIngError] = useState(null)

  // Unstocked ingredients for Add Stock modal
  const [availableIngredients, setAvailableIngredients] = useState([])
  const [availableLoading, setAvailableLoading] = useState(false)

  // Add/Edit Stock modal
  const [stockModalOpen, setStockModalOpen] = useState(false)
  const [editingStock, setEditingStock] = useState(null)
  const [stockSubmitting, setStockSubmitting] = useState(false)
  const [stockFormError, setStockFormError] = useState(null)

  // Quick Adjust Stock modal
  const [adjusting, setAdjusting] = useState(null)
  const [adjustMode, setAdjustMode] = useState('add')
  const [adjustAmount, setAdjustAmount] = useState('')
  const [adjustBusy, setAdjustBusy] = useState(false)
  const [adjustError, setAdjustError] = useState(null)

  // Delete Stock modal
  const [deletingStock, setDeletingStock] = useState(null)
  const [deletingStockBusy, setDeletingStockBusy] = useState(false)

  // Add/Edit Ingredient modal
  const [ingModalOpen, setIngModalOpen] = useState(false)
  const [editingIng, setEditingIng] = useState(null)
  const [ingSubmitting, setIngSubmitting] = useState(false)
  const [ingFormError, setIngFormError] = useState(null)

  // Delete Ingredient modal
  const [deletingIng, setDeletingIng] = useState(null)
  const [deletingIngBusy, setDeletingIngBusy] = useState(false)

  // Debounce stock search
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = stockQuery.trim()
      if (next === stockSearch) return
      setStockError(null)
      setStockLoading(true)
      setStockSearch(next)
      setStockPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [stockQuery, stockSearch])

  // Debounce ingredient search
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = ingQuery.trim()
      if (next === ingSearch) return
      setIngError(null)
      setIngLoading(true)
      setIngSearch(next)
      setIngPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [ingQuery, ingSearch])

  // Fetch stock levels
  useEffect(() => {
    if (!accessToken) return undefined
    let cancelled = false

    stockService
      .listStocks(
        {
          page: stockPage,
          limit: PAGE_SIZE,
          status: stockStatus || undefined,
          search: stockSearch || undefined,
        },
        accessToken,
      )
      .then((data) => {
        if (cancelled) return
        setStocks(data.items ?? [])
        setSummary(data.summary ?? { total: 0, inStock: 0, lowStock: 0, outOfStock: 0 })
        setStockPagination(data.pagination ?? { page: 1, total: 0, totalPages: 1 })
      })
      .catch((err) => {
        if (!cancelled) setStockError(errorMessage(err))
      })
      .finally(() => {
        if (!cancelled) setStockLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [accessToken, stockPage, stockStatus, stockSearch, reloadKey])

  // Fetch ingredients catalog
  useEffect(() => {
    if (!accessToken) return undefined
    let cancelled = false

    ingredientService
      .listIngredients(
        {
          page: ingPage,
          limit: PAGE_SIZE,
          search: ingSearch || undefined,
        },
        accessToken,
      )
      .then((data) => {
        if (cancelled) return
        setIngredients(data.ingredients ?? [])
        setIngPagination(data.pagination ?? { page: 1, total: 0, totalPages: 1 })
      })
      .catch((err) => {
        if (!cancelled) setIngError(errorMessage(err))
      })
      .finally(() => {
        if (!cancelled) setIngLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [accessToken, ingPage, ingSearch, reloadKey])

  function triggerReload() {
    setStockLoading(true)
    setStockError(null)
    setIngLoading(true)
    setIngError(null)
    setReloadKey((key) => key + 1)
    window.dispatchEvent(new Event('stocks:changed'))
  }

  async function openAddStockModal() {
    setEditingStock(null)
    setStockFormError(null)
    setStockModalOpen(true)
    setAvailableLoading(true)

    try {
      const data = await ingredientService.listIngredients(
        { isActive: 'true', unstocked: 'true', limit: 100 },
        accessToken,
      )
      setAvailableIngredients(data.ingredients ?? [])
    } catch (err) {
      setStockFormError(errorMessage(err))
      setAvailableIngredients([])
    } finally {
      setAvailableLoading(false)
    }
  }

  function openEditStockModal(stock) {
    setEditingStock(stock)
    setStockFormError(null)
    setStockModalOpen(true)
  }

  function closeStockModal() {
    if (stockSubmitting) return
    setStockModalOpen(false)
    setEditingStock(null)
    setStockFormError(null)
  }

  async function handleStockSubmit(event) {
    event.preventDefault()
    if (stockSubmitting) return

    const formData = new FormData(event.currentTarget)
    const quantity = Number(formData.get('quantity'))
    const lowStockThreshold = Number(formData.get('lowStockThreshold'))

    if (!Number.isFinite(quantity) || quantity < 0 || !Number.isFinite(lowStockThreshold) || lowStockThreshold < 0) {
      setStockFormError('Quantity and threshold must be non-negative numbers.')
      return
    }

    setStockSubmitting(true)
    setStockFormError(null)

    try {
      if (editingStock) {
        const result = await stockService.updateStock(
          editingStock.id,
          { quantity, lowStockThreshold },
          accessToken,
        )
        show(`Updated stock for ${result.item.ingredient?.name ?? 'item'}`)
      } else {
        const ingredientId = String(formData.get('ingredientId') ?? '').trim()
        if (!ingredientId) {
          setStockFormError('Select an ingredient first.')
          setStockSubmitting(false)
          return
        }
        const result = await stockService.createStock(
          { ingredientId, quantity, lowStockThreshold },
          accessToken,
        )
        show(`Added stock for ${result.item.ingredient?.name ?? 'item'}`)
        setStockPage(1)
      }
      setStockModalOpen(false)
      setEditingStock(null)
      triggerReload()
    } catch (err) {
      setStockFormError(errorMessage(err))
    } finally {
      setStockSubmitting(false)
    }
  }

  function openAdjustModal(stock) {
    setAdjusting(stock)
    setAdjustMode('add')
    setAdjustAmount('')
    setAdjustError(null)
  }

  function closeAdjustModal() {
    if (adjustBusy) return
    setAdjusting(null)
    setAdjustError(null)
  }

  async function handleAdjustSubmit(event) {
    event.preventDefault()
    if (!adjusting || adjustBusy) return

    const numericAmount = Number(adjustAmount)
    if (!Number.isFinite(numericAmount) || numericAmount < 0) {
      setAdjustError('Enter a valid non-negative number.')
      return
    }
    if ((adjustMode === 'add' || adjustMode === 'deduct') && numericAmount <= 0) {
      setAdjustError('Enter a quantity greater than zero.')
      return
    }

    setAdjustBusy(true)
    setAdjustError(null)

    try {
      const result = await stockService.adjustStock(
        adjusting.id,
        { mode: adjustMode, quantity: numericAmount },
        accessToken,
      )
      show(
        `${result.item.ingredient?.name ?? 'Stock'} is now ${formatQuantity(
          result.item.quantity,
          result.item.ingredient?.unit,
        )}`,
      )
      setAdjusting(null)
      triggerReload()
    } catch (err) {
      setAdjustError(errorMessage(err))
    } finally {
      setAdjustBusy(false)
    }
  }

  async function confirmDeleteStock() {
    if (!deletingStock || deletingStockBusy) return
    setDeletingStockBusy(true)

    try {
      await stockService.deleteStock(deletingStock.id, accessToken)
      show(`Removed stock record for ${deletingStock.ingredient?.name ?? 'item'}`)
      setDeletingStock(null)
      if (stocks.length === 1 && stockPage > 1) {
        setStockPage(stockPage - 1)
      }
      triggerReload()
    } catch (err) {
      show(errorMessage(err))
    } finally {
      setDeletingStockBusy(false)
    }
  }

  function openAddIngredientModal() {
    setEditingIng(null)
    setIngFormError(null)
    setIngModalOpen(true)
  }

  function openEditIngredientModal(ingredient) {
    setEditingIng(ingredient)
    setIngFormError(null)
    setIngModalOpen(true)
  }

  function closeIngredientModal() {
    if (ingSubmitting) return
    setIngModalOpen(false)
    setEditingIng(null)
    setIngFormError(null)
  }

  async function handleIngredientSubmit(event) {
    event.preventDefault()
    if (ingSubmitting) return

    const formData = new FormData(event.currentTarget)
    const name = String(formData.get('name') ?? '').trim()
    const unit = String(formData.get('unit') ?? 'pcs').trim() || 'pcs'
    const isActive = formData.get('isActive') === 'on'

    if (name.length < 2) {
      setIngFormError('Ingredient name must be at least 2 characters.')
      return
    }

    setIngSubmitting(true)
    setIngFormError(null)

    try {
      if (editingIng) {
        const result = await ingredientService.updateIngredient(
          editingIng.id,
          { name, unit, isActive },
          accessToken,
        )
        show(`Updated ingredient "${result.ingredient.name}"`)
      } else {
        const result = await ingredientService.createIngredient(
          { name, unit, isActive },
          accessToken,
        )
        show(`Added ingredient "${result.ingredient.name}"`)
        setIngPage(1)
      }
      setIngModalOpen(false)
      setEditingIng(null)
      triggerReload()
    } catch (err) {
      setIngFormError(errorMessage(err))
    } finally {
      setIngSubmitting(false)
    }
  }

  async function toggleIngredientActive(ingredient) {
    try {
      const result = await ingredientService.updateIngredient(
        ingredient.id,
        { isActive: !ingredient.isActive },
        accessToken,
      )
      show(
        `${result.ingredient.name} is now ${result.ingredient.isActive ? 'Active' : 'Inactive'}`,
      )
      triggerReload()
    } catch (err) {
      show(errorMessage(err))
    }
  }

  async function confirmDeleteIngredient() {
    if (!deletingIng || deletingIngBusy) return
    setDeletingIngBusy(true)

    try {
      await ingredientService.deleteIngredient(deletingIng.id, accessToken)
      show(`Deleted ingredient "${deletingIng.name}"`)
      setDeletingIng(null)
      if (ingredients.length === 1 && ingPage > 1) {
        setIngPage(ingPage - 1)
      }
      triggerReload()
    } catch (err) {
      show(errorMessage(err))
    } finally {
      setDeletingIngBusy(false)
    }
  }

  const previewQuantity = (() => {
    if (!adjusting) return null
    const parsed = Number(adjustAmount)
    if (!adjustAmount || !Number.isFinite(parsed) || parsed < 0) return adjusting.quantity
    if (adjustMode === 'add') return Math.round((adjusting.quantity + parsed) * 100) / 100
    if (adjustMode === 'deduct') return Math.round((adjusting.quantity - parsed) * 100) / 100
    return Math.round(parsed * 100) / 100
  })()

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Restaurant Management' }, { label: 'Stocks' }]}
        title="Stocks & Ingredients"
        description="Manage your ingredient catalog and track kitchen stock levels."
        actions={
          <>
            <Button variant="outline" icon="add" onClick={openAddIngredientModal}>
              Add Ingredient
            </Button>
            <Button icon="inventory_2" onClick={openAddStockModal}>
              Add Stock
            </Button>
          </>
        }
      />

      <section
        aria-label="Stock summary"
        className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4"
      >
        <SummaryCard
          label="Tracked Ingredients"
          value={String(summary.total)}
          icon="inventory_2"
          iconClassName="bg-primary-container text-on-primary-container"
        />
        <SummaryCard
          label="In Stock"
          value={String(summary.inStock)}
          icon="check_circle"
          iconClassName="bg-secondary-container text-on-secondary-container"
        />
        <SummaryCard
          label="Low Stock"
          value={String(summary.lowStock)}
          icon="warning"
          iconClassName="bg-warning/15 text-warning"
        />
        <SummaryCard
          label="Out of Stock"
          value={String(summary.outOfStock)}
          icon="error"
          iconClassName="bg-error-container text-on-error-container"
        />
      </section>

      <div>
        <Tabs
          label="Inventory views"
          value={tab}
          onChange={setTab}
          items={[
            { value: 'stocks', label: `Stock Levels (${summary.total})` },
            { value: 'ingredients', label: `Ingredients (${ingPagination.total})` },
          ]}
        />
      </div>

      {tab === 'stocks' ? (
        <TableCard
          toolbar={
            <div className="flex w-full flex-col gap-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <SearchField
                  id="stocks-search"
                  label="Search stock records"
                  placeholder="Search by ingredient name or unit…"
                  value={stockQuery}
                  onChange={(event) => setStockQuery(event.target.value)}
                  className="sm:max-w-sm"
                />
                <div
                  className="flex flex-wrap gap-1.5"
                  role="group"
                  aria-label="Filter stocks by status"
                >
                  {STOCK_STATUS_FILTERS.map((filter) => {
                    const active = stockStatus === filter.value
                    return (
                      <button
                        key={filter.value || 'all'}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          if (stockStatus === filter.value) return
                          setStockError(null)
                          setStockLoading(true)
                          setStockStatus(filter.value)
                          setStockPage(1)
                        }}
                        className={cn(
                          'rounded-full border px-3 py-1 font-label text-label-md transition-colors motion-state',
                          active
                            ? 'border-primary bg-primary text-on-primary'
                            : 'border-outline bg-surface text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface',
                        )}
                      >
                        {filter.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          }
          footer={
            stockPagination.totalPages > 1 ? (
              <Pagination
                page={stockPagination.page}
                pageCount={stockPagination.totalPages}
                onChange={(nextPage) => {
                  setStockError(null)
                  setStockLoading(true)
                  setStockPage(nextPage)
                }}
              />
            ) : null
          }
        >
          {stockError ? (
            <div className="p-5">
              <EmptyState
                icon="error_outline"
                title="Could not load stocks"
                description={stockError}
                action={
                  <Button variant="secondary" size="sm" onClick={triggerReload}>
                    Retry
                  </Button>
                }
              />
            </div>
          ) : stockLoading ? (
            <p role="status" className="p-6 text-center text-body-md text-on-surface-variant">
              Loading stocks…
            </p>
          ) : stocks.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon="inventory_2"
                title="No stock records found"
                description="Add an ingredient to the catalog, then add its stock level here."
                action={
                  <Button size="sm" icon="add" onClick={openAddStockModal}>
                    Add Stock
                  </Button>
                }
              />
            </div>
          ) : (
            <Table>
              <THead>
                <tr>
                  <Th>Ingredient</Th>
                  <Th className="text-right">Current Stock</Th>
                  <Th className="text-right md:max-xl:hidden">Low Threshold</Th>
                  <Th>Status</Th>
                  <Th className="md:max-xl:hidden">Updated</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </THead>
              <TBody>
                {stocks.map((item) => {
                  const statusMeta = STOCK_STATUS_META[item.status] ?? {
                    label: item.status,
                    tone: 'neutral',
                  }
                  const ingName = item.ingredient?.name ?? 'Unknown ingredient'
                  const ingUnit = item.ingredient?.unit ?? ''

                  return (
                    <Tr key={item.id}>
                      <Td label="Ingredient" className="font-medium text-on-surface">
                        <span className="flex items-center gap-2">
                          <span>{ingName}</span>
                          {item.ingredient && !item.ingredient.isActive ? (
                            <Badge tone="neutral">Inactive</Badge>
                          ) : null}
                        </span>
                      </Td>
                      <Td label="Current Stock" className="text-right tabular-nums whitespace-nowrap">
                        {formatQuantity(item.quantity, ingUnit)}
                      </Td>
                      <Td
                        label="Low Threshold"
                        className="text-right text-on-surface-variant tabular-nums whitespace-nowrap md:max-xl:hidden"
                      >
                        {formatQuantity(item.lowStockThreshold, ingUnit)}
                      </Td>
                      <Td label="Status">
                        <Badge tone={statusMeta.tone} dot>
                          {statusMeta.label}
                        </Badge>
                      </Td>
                      <Td
                        label="Updated"
                        className="text-body-sm text-on-surface-variant whitespace-nowrap md:max-xl:hidden"
                      >
                        {formatShortDate(item.updatedAt)}
                      </Td>
                      <Td label="Actions" className="text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openAdjustModal(item)}
                          >
                            Update Stock
                          </Button>
                          <IconButton
                            icon="edit"
                            label={`Edit ${ingName} stock`}
                            onClick={() => openEditStockModal(item)}
                          />
                          <IconButton
                            icon="delete"
                            label={`Delete ${ingName} stock`}
                            onClick={() => setDeletingStock(item)}
                          />
                        </div>
                      </Td>
                    </Tr>
                  )
                })}
              </TBody>
            </Table>
          )}
        </TableCard>
      ) : (
        <TableCard
          toolbar={
            <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <SearchField
                id="ingredients-search"
                label="Search ingredients"
                placeholder="Search ingredient name or unit…"
                value={ingQuery}
                onChange={(event) => setIngQuery(event.target.value)}
                className="sm:max-w-sm"
              />
              <Button size="sm" icon="add" onClick={openAddIngredientModal}>
                New Ingredient
              </Button>
            </div>
          }
          footer={
            ingPagination.totalPages > 1 ? (
              <Pagination
                page={ingPagination.page}
                pageCount={ingPagination.totalPages}
                onChange={(nextPage) => {
                  setIngError(null)
                  setIngLoading(true)
                  setIngPage(nextPage)
                }}
              />
            ) : null
          }
        >
          {ingError ? (
            <div className="p-5">
              <EmptyState
                icon="error_outline"
                title="Could not load ingredients"
                description={ingError}
                action={
                  <Button variant="secondary" size="sm" onClick={triggerReload}>
                    Retry
                  </Button>
                }
              />
            </div>
          ) : ingLoading ? (
            <p role="status" className="p-6 text-center text-body-md text-on-surface-variant">
              Loading ingredients…
            </p>
          ) : ingredients.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon="grocery"
                title="No ingredients yet"
                description="Add ingredient names here so you can select them when creating stock records."
                action={
                  <Button size="sm" icon="add" onClick={openAddIngredientModal}>
                    Add Ingredient
                  </Button>
                }
              />
            </div>
          ) : (
            <Table>
              <THead>
                <tr>
                  <Th>Name</Th>
                  <Th>Unit</Th>
                  <Th>Stock</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </THead>
              <TBody>
                {ingredients.map((ingredient) => (
                  <Tr key={ingredient.id}>
                    <Td label="Name" className="font-medium text-on-surface">
                      {ingredient.name}
                    </Td>
                    <Td label="Unit" className="text-on-surface-variant">
                      {ingredient.unit}
                    </Td>
                    <Td label="Stock">
                      <Badge tone={ingredient.hasStock ? 'info' : 'neutral'}>
                        {ingredient.hasStock ? 'Tracked' : 'Not stocked'}
                      </Badge>
                    </Td>
                    <Td label="Status">
                      <Badge tone={ingredient.isActive ? 'success' : 'neutral'} dot>
                        {ingredient.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </Td>
                    <Td label="Actions" className="text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleIngredientActive(ingredient)}
                        >
                          {ingredient.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                        <IconButton
                          icon="edit"
                          label={`Edit ${ingredient.name}`}
                          onClick={() => openEditIngredientModal(ingredient)}
                        />
                        <IconButton
                          icon="delete"
                          label={`Delete ${ingredient.name}`}
                          disabled={ingredient.hasStock}
                          title={
                            ingredient.hasStock
                              ? 'Remove the stock record before deleting this ingredient'
                              : `Delete ${ingredient.name}`
                          }
                          onClick={() => setDeletingIng(ingredient)}
                        />
                      </div>
                    </Td>
                  </Tr>
                ))}
              </TBody>
            </Table>
          )}
        </TableCard>
      )}

      {/* Add / Edit Stock Modal */}
      <Modal
        open={stockModalOpen}
        onClose={closeStockModal}
        title={editingStock ? `Edit ${editingStock.ingredient?.name ?? 'Stock'}` : 'Add Stock'}
        description={
          editingStock
            ? 'Adjust the current quantity or low-stock alert threshold.'
            : 'Select an ingredient from your catalog to start tracking its stock.'
        }
        footer={
          <>
            <Button variant="ghost" onClick={closeStockModal} disabled={stockSubmitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="stock-form"
              disabled={stockSubmitting || (!editingStock && availableIngredients.length === 0)}
            >
              {stockSubmitting ? 'Saving…' : editingStock ? 'Save Changes' : 'Add Stock'}
            </Button>
          </>
        }
      >
        <form
          key={editingStock ? editingStock.id : 'new-stock'}
          id="stock-form"
          onSubmit={handleStockSubmit}
          className="flex flex-col gap-4"
        >
          {stockFormError ? (
            <p
              role="alert"
              className="rounded-base border border-error/40 bg-error-container/30 px-3 py-2 text-body-sm text-on-error-container"
            >
              {stockFormError}
            </p>
          ) : null}

          {!editingStock ? (
            availableLoading ? (
              <p className="text-body-sm text-on-surface-variant">Loading ingredients…</p>
            ) : availableIngredients.length === 0 ? (
              <div className="flex flex-col gap-3 rounded-base border border-outline bg-surface-container-low p-4">
                <p className="text-body-sm text-on-surface-variant">
                  All active ingredients already have stock records (or none have been added yet).
                </p>
                <div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    icon="add"
                    onClick={() => {
                      setStockModalOpen(false)
                      openAddIngredientModal()
                    }}
                  >
                    Create New Ingredient
                  </Button>
                </div>
              </div>
            ) : (
              <Field id="stock-ingredient" label="Ingredient" required>
                {(props) => (
                  <Select
                    {...props}
                    name="ingredientId"
                    defaultValue={availableIngredients[0]?.id ?? ''}
                    required
                  >
                    {availableIngredients.map((ing) => (
                      <option key={ing.id} value={ing.id}>
                        {ing.name} ({ing.unit})
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
            )
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              id="stock-quantity"
              label={
                editingStock?.ingredient?.unit
                  ? `Quantity (${editingStock.ingredient.unit})`
                  : 'Quantity'
              }
              required
            >
              {(props) => (
                <Input
                  {...props}
                  name="quantity"
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={editingStock ? String(editingStock.quantity) : ''}
                  placeholder="e.g. 10"
                  required
                />
              )}
            </Field>
            <Field
              id="stock-threshold"
              label={
                editingStock?.ingredient?.unit
                  ? `Low-stock threshold (${editingStock.ingredient.unit})`
                  : 'Low-stock threshold'
              }
              required
            >
              {(props) => (
                <Input
                  {...props}
                  name="lowStockThreshold"
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={editingStock ? String(editingStock.lowStockThreshold) : ''}
                  placeholder="e.g. 5"
                  required
                />
              )}
            </Field>
          </div>
        </form>
      </Modal>

      {/* Quick Adjust Stock Modal */}
      <Modal
        open={Boolean(adjusting)}
        onClose={closeAdjustModal}
        title={adjusting ? `Update ${adjusting.ingredient?.name ?? 'Stock'}` : 'Update Stock'}
        description={
          adjusting
            ? `Current stock: ${formatQuantity(adjusting.quantity, adjusting.ingredient?.unit)} (alert at ≤ ${formatQuantity(adjusting.lowStockThreshold, adjusting.ingredient?.unit)}).`
            : ''
        }
        footer={
          <>
            <Button variant="ghost" onClick={closeAdjustModal} disabled={adjustBusy}>
              Cancel
            </Button>
            <Button type="submit" form="adjust-stock-form" disabled={adjustBusy}>
              {adjustBusy ? 'Updating…' : 'Update Stock'}
            </Button>
          </>
        }
      >
        <form id="adjust-stock-form" onSubmit={handleAdjustSubmit} className="flex flex-col gap-4">
          {adjustError ? (
            <p
              role="alert"
              className="rounded-base border border-error/40 bg-error-container/30 px-3 py-2 text-body-sm text-on-error-container"
            >
              {adjustError}
            </p>
          ) : null}

          <Field id="adjust-mode" label="Update type" required>
            {(props) => (
              <Select
                {...props}
                value={adjustMode}
                onChange={(event) => setAdjustMode(event.target.value)}
              >
                {STOCK_ADJUST_MODES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>

          <Field
            id="adjust-amount"
            label={`Quantity (${adjusting?.ingredient?.unit ?? 'units'})`}
            required
          >
            {(props) => (
              <Input
                {...props}
                type="number"
                min={adjustMode === 'set' ? '0' : '0.01'}
                step="0.01"
                value={adjustAmount}
                onChange={(event) => setAdjustAmount(event.target.value)}
                placeholder="0"
                required
              />
            )}
          </Field>

          {adjusting ? (
            <p className="text-body-sm text-on-surface-variant">
              New quantity:{' '}
              <span
                className={cn(
                  'font-label font-medium tabular-nums',
                  previewQuantity < 0 ? 'text-error' : 'text-on-surface',
                )}
              >
                {formatQuantity(previewQuantity, adjusting.ingredient?.unit)}
              </span>
            </p>
          ) : null}
        </form>
      </Modal>

      {/* Delete Stock Confirm Modal */}
      <Modal
        open={Boolean(deletingStock)}
        onClose={() => {
          if (!deletingStockBusy) setDeletingStock(null)
        }}
        title="Delete Stock Record"
        description={
          deletingStock
            ? `Stop tracking stock for "${deletingStock.ingredient?.name ?? 'this ingredient'}"? The ingredient itself will remain in your catalog.`
            : ''
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeletingStock(null)} disabled={deletingStockBusy}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmDeleteStock} disabled={deletingStockBusy}>
              {deletingStockBusy ? 'Deleting…' : 'Delete Record'}
            </Button>
          </>
        }
      />

      {/* Add / Edit Ingredient Modal */}
      <Modal
        open={ingModalOpen}
        onClose={closeIngredientModal}
        title={editingIng ? 'Edit Ingredient' : 'Add Ingredient'}
        description="Ingredients stored here can be selected when adding stock levels."
        footer={
          <>
            <Button variant="ghost" onClick={closeIngredientModal} disabled={ingSubmitting}>
              Cancel
            </Button>
            <Button type="submit" form="ingredient-form" disabled={ingSubmitting}>
              {ingSubmitting ? 'Saving…' : editingIng ? 'Save Changes' : 'Save Ingredient'}
            </Button>
          </>
        }
      >
        <form
          key={editingIng ? editingIng.id : 'new-ingredient'}
          id="ingredient-form"
          onSubmit={handleIngredientSubmit}
          className="flex flex-col gap-4"
        >
          {ingFormError ? (
            <p
              role="alert"
              className="rounded-base border border-error/40 bg-error-container/30 px-3 py-2 text-body-sm text-on-error-container"
            >
              {ingFormError}
            </p>
          ) : null}

          <Field id="ingredient-name" label="Ingredient name" required>
            {(props) => (
              <Input
                {...props}
                name="name"
                defaultValue={editingIng?.name ?? ''}
                placeholder="e.g. Basmati Rice"
                minLength={2}
                maxLength={80}
                required
              />
            )}
          </Field>

          <Field id="ingredient-unit" label="Unit" hint="Common: kg, g, L, ml, pcs, packs" required>
            {(props) => (
              <>
                <Input
                  {...props}
                  name="unit"
                  list="stock-unit-suggestions"
                  defaultValue={editingIng?.unit ?? 'kg'}
                  maxLength={20}
                  required
                />
                <datalist id="stock-unit-suggestions">
                  {COMMON_UNITS.map((unit) => (
                    <option key={unit} value={unit} />
                  ))}
                </datalist>
              </>
            )}
          </Field>

          <Checkbox
            id="ingredient-active"
            name="isActive"
            defaultChecked={editingIng ? editingIng.isActive : true}
            label="Active (available for stock tracking and dashboard alerts)"
          />
        </form>
      </Modal>

      {/* Delete Ingredient Confirm Modal */}
      <Modal
        open={Boolean(deletingIng)}
        onClose={() => {
          if (!deletingIngBusy) setDeletingIng(null)
        }}
        title="Delete Ingredient"
        description={
          deletingIng
            ? `Permanently delete "${deletingIng.name}" from the ingredient catalog?`
            : ''
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeletingIng(null)} disabled={deletingIngBusy}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmDeleteIngredient} disabled={deletingIngBusy}>
              {deletingIngBusy ? 'Deleting…' : 'Delete Ingredient'}
            </Button>
          </>
        }
      />

      <Toast message={message} onDismiss={dismiss} />
    </>
  )
}
