import { useEffect, useState } from 'react'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Card, CardHeader } from '../../components/ui/Card.jsx'
import { Select } from '../../components/ui/Form.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { PageHeader } from '../../components/ui/PageHeader.jsx'
import { Progress } from '../../components/ui/Tabs.jsx'
import { EmptyState, StatCard } from '../../components/ui/StatCard.jsx'
import { Table, TableCard, TBody, Td, Th, THead, Tr } from '../../components/ui/Table.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { formatMoney, formatMoneyCompact } from '../../lib/format.js'
import {
  ORDER_STATUS_META,
  ORDER_TYPE_LABELS,
  formatOrderDateTime,
  orderItemCount,
} from '../../lib/order.js'
import { KPIS, LOW_STOCK_ALERTS } from '../../data/dashboard.js'
import { orderService } from '../../services/order.js'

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

function LowStockCard() {
  const tones = { warning: 'text-warning', error: 'text-error', info: 'text-info' }

  return (
    <Card className="flex flex-col gap-4 p-5">
      <CardHeader
        title="Low Stock Alerts"
        description="Demo data until inventory tracking is built"
        action={<Badge tone="error">{LOW_STOCK_ALERTS.length} items</Badge>}
      />
      <ul className="flex flex-col divide-y divide-outline">
        {LOW_STOCK_ALERTS.map((item) => (
          <li key={item.name} className="flex items-center justify-between gap-3 py-2.5">
            <span className="flex items-center gap-2 text-body-md text-on-surface">
              <Icon name="inventory_2" size={18} className={tones[item.tone]} />
              {item.name}
            </span>
            <span className={`text-label-md whitespace-nowrap ${tones[item.tone]}`}>{item.left}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

function kpiValue(id, kpis) {
  if (!kpis) return '—'
  if (id === 'revenue') return formatMoney(kpis.revenue)
  return String(kpis[id] ?? 0)
}

export function DashboardPage() {
  const { accessToken } = useAuth()
  const [range, setRange] = useState('7d')
  const [stats, setStats] = useState(null)
  const [recentOrders, setRecentOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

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

  function retry() {
    setLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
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
          <LowStockCard />
        </div>
      </section>
    </>
  )
}
