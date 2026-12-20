import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Card, CardHeader } from '../../components/ui/Card.jsx'
import { Field, Input, Select } from '../../components/ui/Form.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { PageHeader } from '../../components/ui/PageHeader.jsx'
import { Progress } from '../../components/ui/Tabs.jsx'
import { EmptyState, StatCard } from '../../components/ui/StatCard.jsx'
import { Table, TableCard, TBody, Td, Th, THead, Tr } from '../../components/ui/Table.jsx'
import { Toast } from '../../components/ui/Toast.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useToast } from '../../hooks/useToast.js'
import { cn } from '../../lib/cn.js'
import { formatMoney, formatMoneyCompact } from '../../lib/format.js'
import {
  ORDER_STATUS_META,
  ORDER_TYPE_LABELS,
  formatOrderDateTime,
  orderItemCount,
} from '../../lib/order.js'
import { KPIS } from '../../data/dashboard.js'
import { STOCK_ADJUST_MODES, formatQuantity } from '../../data/stocks.js'
import { orderService } from '../../services/order.js'
import { stockService } from '../../services/stock.js'

const CHART_WIDTH = 640
const CHART_HEIGHT = 220
const CHART_PADDING = { top: 12, right: 8, bottom: 28, left: 40 }
const MAX_CHART_LABELS = 8

/** Bar colour per order status, kept next to the donut that uses it. */
const STATUS_BAR_CLASSES = {
  pending: 'bg-warning',
  confirmed: 'bg-info',
  preparing: 'bg-primary',
  ready: 'bg-secondary',
  completed: 'bg-success',
}

const RANGE_LABELS = {
  today: 'Today',
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
}

function buildChartGeometry(series) {
  const values = series.map((point) => point.revenue)
  const max = Math.max(1, ...values)
  const plotWidth = CHART_WIDTH - CHART_PADDING.left - CHART_PADDING.right
  const plotHeight = CHART_HEIGHT - CHART_PADDING.top - CHART_PADDING.bottom
  const stepX = series.length > 1 ? plotWidth / (series.length - 1) : 0

  const points = series.map((point, index) => ({
    ...point,
    x: series.length > 1 ? CHART_PADDING.left + index * stepX : CHART_PADDING.left + plotWidth / 2,
    y: CHART_PADDING.top + plotHeight - (point.revenue / max) * plotHeight,
  }))

  const line = points.map((point) => `${point.x},${point.y}`).join(' ')
  const baseline = CHART_PADDING.top + plotHeight
  const area =
    points.length > 1
      ? `${points[0].x},${baseline} ${line} ${points[points.length - 1].x},${baseline}`
      : ''

  return { points, line, area, max, plotWidth, plotHeight }
}

function chartTickLabel(date, range) {
  if (range === 'today') return 'Today'
  const parsed = new Date(`${date}T00:00:00`)
  if (range === '7d') return parsed.toLocaleDateString(undefined, { weekday: 'short' })
  return parsed.toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' })
}

function RevenueChart({ series, range }) {
  const { points, line, area, max, plotWidth, plotHeight } = buildChartGeometry(series)
  const gridSteps = 4
  const labelEvery = Math.max(1, Math.ceil(points.length / MAX_CHART_LABELS))

  return (
    <figure className="flex flex-col gap-2">
      <svg
        viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
        role="img"
        aria-label={`Revenue overview line chart for ${RANGE_LABELS[range] ?? range}, highest day at ${formatMoney(max)}`}
        className="h-56 w-full"
      >
        <defs>
          <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#20a36b" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#20a36b" stopOpacity="0" />
          </linearGradient>
        </defs>

        {Array.from({ length: gridSteps + 1 }, (_, index) => {
          const y = CHART_PADDING.top + (plotHeight / gridSteps) * index
          const value = (max / gridSteps) * (gridSteps - index)
          return (
            <g key={index}>
              <line
                x1={CHART_PADDING.left}
                x2={CHART_PADDING.left + plotWidth}
                y1={y}
                y2={y}
                stroke="#e7ece8"
                strokeWidth="1"
              />
              <text x={CHART_PADDING.left - 8} y={y + 4} textAnchor="end" fill="#55615b" fontSize="11">
                {formatMoneyCompact(Math.round(value))}
              </text>
            </g>
          )
        })}

        {area ? <polygon points={area} fill="url(#revenue-fill)" /> : null}
        <polyline
          points={line}
          fill="none"
          stroke="#20a36b"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((point, index) => (
          <g key={point.date}>
            <circle cx={point.x} cy={point.y} r="3.5" fill="#174d3a" />
            {index % labelEvery === 0 || index === points.length - 1 ? (
              <text
                x={point.x}
                y={CHART_HEIGHT - 8}
                textAnchor="middle"
                fill="#55615b"
                fontSize="11"
              >
                {chartTickLabel(point.date, range)}
              </text>
            ) : null}
          </g>
        ))}
      </svg>
    </figure>
  )
}

function OrderStatusCard({ breakdown, range }) {
  const total = breakdown.reduce((sum, entry) => sum + entry.count, 0)

  let cursor = 0
  const gradientStops = breakdown
    .map((entry) => {
      const color = `var(--color-${STATUS_BAR_CLASSES[entry.status]?.replace('bg-', '') ?? 'outline'})`
      const start = cursor
      cursor += entry.share
      return `${color} ${start}% ${entry.share === 0 ? start : cursor}%`
    })
    .join(', ')

  return (
    <Card className="flex min-w-0 flex-col gap-4 p-5">
      <CardHeader title="Order Status" description={RANGE_LABELS[range] ?? range} />
      {total === 0 ? (
        <EmptyState
          icon="pie_chart"
          title="No orders in this range"
          description="Order status shares appear once orders are placed."
        />
      ) : (
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:gap-5">
          <div
            role="img"
            aria-label={`Order status: ${breakdown
              .map((entry) => `${ORDER_STATUS_META[entry.status]?.label ?? entry.status} ${entry.share}%`)
              .join(', ')}`}
            className="relative size-28 shrink-0 rounded-full"
            style={{ background: `conic-gradient(${gradientStops})` }}
          >
            <div className="absolute inset-4 flex flex-col items-center justify-center rounded-full bg-surface-container-lowest">
              <span className="text-headline-sm tabular-nums">{total}</span>
              <span className="text-body-sm text-on-surface-variant">
                {total === 1 ? 'order' : 'orders'}
              </span>
            </div>
          </div>

          <ul className="flex min-w-0 flex-1 flex-col gap-2">
            {breakdown.map((entry) => (
              <li key={entry.status} className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-body-md text-on-surface-variant">
                  <span
                    aria-hidden="true"
                    className={`size-2 rounded-full ${STATUS_BAR_CLASSES[entry.status] ?? 'bg-outline'}`}
                  />
                  {ORDER_STATUS_META[entry.status]?.label ?? entry.status}
                </span>
                <span className="font-label text-label-md text-on-surface tabular-nums">
                  {entry.share}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  )
}

function RecentOrdersCard({ orders, loading, error, onRetry }) {
  return (
    <TableCard title="Recent Orders">
      {loading ? (
        <div className="p-4 sm:p-5">
          <p role="status" className="text-center text-body-md text-on-surface-variant">
            Loading recent orders…
          </p>
        </div>
      ) : error ? (
        <div className="p-4 sm:p-5">
          <EmptyState
            icon="cloud_off"
            title="Could not load recent orders"
            description={error}
            action={
              <Button variant="outline" size="sm" onClick={onRetry}>
                Try again
              </Button>
            }
          />
        </div>
      ) : orders.length === 0 ? (
        <div className="p-4 sm:p-5">
          <EmptyState
            icon="receipt_long"
            title="No orders yet"
            description="New customer orders will appear here."
          />
        </div>
      ) : (
        <Table>
          <THead>
            <tr>
              <Th>Order</Th>
              <Th>Customer</Th>
              <Th>Type</Th>
              <Th className="text-right">Items</Th>
              <Th className="text-right">Amount</Th>
              <Th>Status</Th>
              <Th>Placed</Th>
            </tr>
          </THead>
          <TBody>
            {orders.map((order) => {
              const statusMeta = ORDER_STATUS_META[order.status] ?? {
                label: order.status,
                tone: 'neutral',
              }

              return (
                <Tr key={order.id}>
                  <Td label="Order" className="font-mono text-mono-md whitespace-nowrap">
                    {order.orderNumber}
                  </Td>
                  <Td label="Customer" className="whitespace-nowrap">
                    {order.customerName}
                  </Td>
                  <Td label="Type" className="text-on-surface-variant">
                    {ORDER_TYPE_LABELS[order.type] ?? order.type}
                  </Td>
                  <Td label="Items" className="text-right tabular-nums">
                    {orderItemCount(order)}
                  </Td>
                  <Td label="Amount" className="text-right tabular-nums">
                    {formatMoney(order.total)}
                  </Td>
                  <Td label="Status">
                    <Badge tone={statusMeta.tone} dot>
                      {statusMeta.label}
                    </Badge>
                  </Td>
                  <Td label="Placed" className="text-on-surface-variant whitespace-nowrap">
                    {formatOrderDateTime(order.createdAt)}
                  </Td>
                </Tr>
              )
            })}
          </TBody>
        </Table>
      )}
    </TableCard>
  )
}

function PopularDishesCard({ dishes, range }) {
  const topQuantity = Math.max(1, ...dishes.map((dish) => dish.quantity))

  return (
    <Card className="flex flex-col gap-4 p-5">
      <CardHeader title="Popular Dishes" description={RANGE_LABELS[range] ?? range} />
      {dishes.length === 0 ? (
        <p className="text-body-md text-on-surface-variant">
          No dishes sold in this range yet.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {dishes.map((dish) => (
            <li key={dish.name} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-body-md text-on-surface">{dish.name}</span>
                <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                  {dish.quantity} sold
                </span>
              </div>
              <Progress
                value={(dish.quantity / topQuantity) * 100}
                label={`${dish.name} share of the best selling dish`}
              />
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function LowStockCard({ alerts, loading, error, canManage, onUpdate, onRetry }) {
  const items = alerts?.items ?? []
  const totalAlerts = alerts?.counts?.total ?? 0

  return (
    <Card className="flex flex-col gap-4 p-5">
      <CardHeader
        title="Low Stock Alerts"
        description={
          canManage ? (
            <Link
              to="/admin/stocks"
              className="text-body-sm text-primary hover:underline focus-visible:ring-2 focus-visible:ring-primary"
            >
              Manage Stocks
            </Link>
          ) : (
            'Active ingredients at or below threshold'
          )
        }
        action={
          totalAlerts > 0 ? (
            <Badge tone="error">{totalAlerts} {totalAlerts === 1 ? 'item' : 'items'}</Badge>
          ) : (
            <Badge tone="success">All stocked</Badge>
          )
        }
      />

      {loading && !alerts ? (
        <p role="status" className="py-4 text-center text-body-sm text-on-surface-variant">
          Loading stock alerts…
        </p>
      ) : error ? (
        <div className="flex items-center justify-between gap-3 py-2">
          <p className="text-body-sm text-error">{error}</p>
          <Button variant="ghost" size="sm" onClick={onRetry}>
            Retry
          </Button>
        </div>
      ) : items.length === 0 ? (
        <p className="py-2 text-body-sm text-on-surface-variant">
          No low or out-of-stock ingredients right now.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-outline">
          {items.map((item) => {
            const isOut = item.status === 'out'
            const toneClass = isOut ? 'text-error' : 'text-warning'

            return (
              <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="flex min-w-0 items-center gap-2">
                  <Icon name="inventory_2" size={18} className={cn('shrink-0', toneClass)} />
                  <div className="min-w-0">
                    <p className="truncate text-body-md text-on-surface">{item.ingredient.name}</p>
                    <p className={cn('text-label-md whitespace-nowrap', toneClass)}>
                      {isOut
                        ? 'Out of stock'
                        : `${formatQuantity(item.quantity, item.ingredient.unit)} left`}
                    </p>
                  </div>
                </div>
                {canManage ? (
                  <Button variant="outline" size="sm" onClick={() => onUpdate(item)}>
                    Update
                  </Button>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}

function kpiValue(id, kpis) {
  if (!kpis) return '—'
  if (id === 'revenue') return formatMoney(kpis.revenue)
  return String(kpis[id] ?? 0)
}

export function DashboardPage() {
  const { accessToken, user } = useAuth()
  const { message, show, dismiss } = useToast()
  const canManageStocks = user?.role === 'admin' || user?.role === 'manager'

  const [range, setRange] = useState('7d')
  const [stats, setStats] = useState(null)
  const [recentOrders, setRecentOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [stockAlerts, setStockAlerts] = useState(null)
  const [stockAlertsLoading, setStockAlertsLoading] = useState(true)
  const [stockAlertsError, setStockAlertsError] = useState(null)
  const [stockReloadKey, setStockReloadKey] = useState(0)

  const [updatingStock, setUpdatingStock] = useState(null)
  const [adjustMode, setAdjustMode] = useState('add')
  const [adjustAmount, setAdjustAmount] = useState('')
  const [adjustBusy, setAdjustBusy] = useState(false)
  const [adjustError, setAdjustError] = useState(null)

  useEffect(() => {
    if (!accessToken) return undefined
    let cancelled = false
    setLoading(true)

    function load() {
      Promise.all([
        orderService.getDashboardStats(range, accessToken),
        orderService.listOrders({ limit: 5 }, accessToken),
      ])
        .then(([statsData, recent]) => {
          if (cancelled) return
          setStats(statsData)
          setRecentOrders(recent.orders)
          setError(null)
        })
        .catch((fetchError) => {
          if (cancelled) return
          setError(fetchError?.message ?? 'Something went wrong. Please try again.')
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }

    load()
    window.addEventListener('orders:changed', load)
    return () => {
      cancelled = true
      window.removeEventListener('orders:changed', load)
    }
  }, [accessToken, range, reloadKey])

  useEffect(() => {
    if (!accessToken) return undefined
    let cancelled = false

    function loadAlerts() {
      stockService
        .listAlerts(accessToken)
        .then((data) => {
          if (cancelled) return
          setStockAlerts(data)
          setStockAlertsError(null)
        })
        .catch((fetchError) => {
          if (!cancelled) {
            setStockAlertsError(fetchError?.message ?? 'Could not load stock alerts.')
          }
        })
        .finally(() => {
          if (!cancelled) setStockAlertsLoading(false)
        })
    }

    loadAlerts()
    window.addEventListener('stocks:changed', loadAlerts)
    return () => {
      cancelled = true
      window.removeEventListener('stocks:changed', loadAlerts)
    }
  }, [accessToken, stockReloadKey])

  function retry() {
    setLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }

  function retryStockAlerts() {
    setStockAlertsLoading(true)
    setStockAlertsError(null)
    setStockReloadKey((key) => key + 1)
  }

  function openStockUpdate(item) {
    setUpdatingStock(item)
    setAdjustMode('add')
    setAdjustAmount('')
    setAdjustError(null)
  }

  function closeStockUpdate() {
    if (adjustBusy) return
    setUpdatingStock(null)
    setAdjustError(null)
  }

  async function handleDashboardStockUpdate(event) {
    event.preventDefault()
    if (!updatingStock || adjustBusy) return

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
        updatingStock.id,
        { mode: adjustMode, quantity: numericAmount },
        accessToken,
      )
      show(
        `${result.item.ingredient?.name ?? 'Stock'} updated to ${formatQuantity(
          result.item.quantity,
          result.item.ingredient?.unit,
        )}`,
      )
      setUpdatingStock(null)
      retryStockAlerts()
    } catch (err) {
      setAdjustError(err?.message ?? 'Could not update stock.')
    } finally {
      setAdjustBusy(false)
    }
  }

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Overview' }, { label: 'Dashboard' }]}
        title="Dashboard"
        description="Here's what's happening at your restaurant today."
        actions={
          <div className="flex flex-col gap-1">
            <label htmlFor="dashboard-range" className="sr-only">
              Date range
            </label>
            <Select
              id="dashboard-range"
              value={range}
              onChange={(event) => setRange(event.target.value)}
              className="w-44 bg-surface-container-lowest"
            >
              <option value="today">Today</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
            </Select>
          </div>
        }
      />

      {error && !stats ? (
        <EmptyState
          icon="cloud_off"
          title="Could not load dashboard data"
          description={error}
          action={
            <Button variant="outline" size="sm" onClick={retry}>
              Try again
            </Button>
          }
        />
      ) : null}

      <section
        aria-label="Key Performance Metrics"
        className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4"
      >
        {KPIS.map((kpi) => (
          <StatCard
            key={kpi.id}
            label={kpi.label}
            icon={kpi.icon}
            caption={kpi.caption}
            value={kpiValue(kpi.id, stats?.kpis)}
          />
        ))}
      </section>

      <section aria-label="Revenue and Order Analytics" className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="flex flex-col gap-4 p-5 lg:col-span-2">
          <CardHeader
            title="Revenue Overview"
            description={`Daily revenue · ${RANGE_LABELS[range]}`}
            action={
              stats ? (
                <span className="font-label text-label-md text-on-surface tabular-nums">
                  {formatMoney(stats.kpis.revenue)}
                </span>
              ) : null
            }
          />
          {stats ? (
            <RevenueChart series={stats.revenueSeries} range={range} />
          ) : (
            <p role="status" className="py-16 text-center text-body-md text-on-surface-variant">
              {loading ? 'Loading revenue…' : 'No revenue data.'}
            </p>
          )}
        </Card>

        <OrderStatusCard breakdown={stats?.statusBreakdown ?? []} range={range} />
      </section>

      <section aria-label="Operational Lists" className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <RecentOrdersCard
            orders={recentOrders}
            loading={loading}
            error={error}
            onRetry={retry}
          />
        </div>
        <div className="flex flex-col gap-5">
          <PopularDishesCard dishes={stats?.popularDishes ?? []} range={range} />
          <LowStockCard
            alerts={stockAlerts}
            loading={stockAlertsLoading}
            error={stockAlertsError}
            canManage={canManageStocks}
            onUpdate={openStockUpdate}
            onRetry={retryStockAlerts}
          />
        </div>
      </section>

      <Modal
        open={Boolean(updatingStock)}
        onClose={closeStockUpdate}
        title={updatingStock ? `Update ${updatingStock.ingredient.name}` : 'Update Stock'}
        description={
          updatingStock
            ? `Current stock: ${formatQuantity(
                updatingStock.quantity,
                updatingStock.ingredient.unit,
              )} (alert at ≤ ${formatQuantity(
                updatingStock.lowStockThreshold,
                updatingStock.ingredient.unit,
              )}).`
            : ''
        }
        footer={
          <>
            <Button variant="ghost" onClick={closeStockUpdate} disabled={adjustBusy}>
              Cancel
            </Button>
            <Button type="submit" form="dashboard-stock-form" disabled={adjustBusy}>
              {adjustBusy ? 'Updating…' : 'Update Stock'}
            </Button>
          </>
        }
      >
        <form
          id="dashboard-stock-form"
          onSubmit={handleDashboardStockUpdate}
          className="flex flex-col gap-4"
        >
          {adjustError ? (
            <p
              role="alert"
              className="rounded-base border border-error/40 bg-error-container/30 px-3 py-2 text-body-sm text-on-error-container"
            >
              {adjustError}
            </p>
          ) : null}

          <Field id="dashboard-stock-mode" label="Update type" required>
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
            id="dashboard-stock-amount"
            label={`Quantity (${updatingStock?.ingredient.unit ?? 'units'})`}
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
        </form>
      </Modal>

      <Toast message={message} onDismiss={dismiss} />
    </>
  )
}
