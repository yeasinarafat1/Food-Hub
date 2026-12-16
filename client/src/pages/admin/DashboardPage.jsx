import { useEffect, useState } from 'react'
import { Badge } from '../../components/ui/Badge.jsx'
import { Card, CardHeader } from '../../components/ui/Card.jsx'
import { Select } from '../../components/ui/Form.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { PageHeader } from '../../components/ui/PageHeader.jsx'
import { Progress } from '../../components/ui/Tabs.jsx'
import { StatCard } from '../../components/ui/StatCard.jsx'
import { Table, TableCard, TBody, Td, Th, THead, Tr } from '../../components/ui/Table.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { LOW_STOCK_ALERTS, KPIS, ORDER_STATUS, POPULAR_DISHES, RECENT_ORDERS, REVENUE_SERIES } from '../../data/dashboard.js'
import { orderService } from '../../services/order.js'

const CHART_WIDTH = 640
const CHART_HEIGHT = 220
const CHART_PADDING = { top: 12, right: 8, bottom: 28, left: 40 }

function buildChartGeometry(series) {
  const max = Math.max(...series.map((point) => point.value))
  const plotWidth = CHART_WIDTH - CHART_PADDING.left - CHART_PADDING.right
  const plotHeight = CHART_HEIGHT - CHART_PADDING.top - CHART_PADDING.bottom
  const stepX = series.length > 1 ? plotWidth / (series.length - 1) : 0

  const points = series.map((point, index) => ({
    ...point,
    x: CHART_PADDING.left + index * stepX,
    y: CHART_PADDING.top + plotHeight - (point.value / max) * plotHeight,
  }))

  const line = points.map((point) => `${point.x},${point.y}`).join(' ')
  const area = `${CHART_PADDING.left},${CHART_PADDING.top + plotHeight} ${line} ${CHART_PADDING.left + plotWidth},${CHART_PADDING.top + plotHeight}`

  return { points, line, area, max, plotWidth, plotHeight }
}

function RevenueChart({ series }) {
  const { points, line, area, max, plotWidth, plotHeight } = buildChartGeometry(series)
  const gridSteps = 4

  return (
    <figure className="flex flex-col gap-2">
      <svg
        viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
        role="img"
        aria-label={`Revenue overview line chart, ${series[0].label} to ${series[series.length - 1].label}, highest day at $${max.toLocaleString('en-US')}`}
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
          const value = Math.round((max / gridSteps) * (gridSteps - index))
          return (
            <g key={value}>
              <line
                x1={CHART_PADDING.left}
                x2={CHART_PADDING.left + plotWidth}
                y1={y}
                y2={y}
                stroke="#e7ece8"
                strokeWidth="1"
              />
              <text x={CHART_PADDING.left - 8} y={y + 4} textAnchor="end" fill="#55615b" fontSize="11">
                ${value >= 1000 ? `${(value / 1000).toFixed(1)}k` : value}
              </text>
            </g>
          )
        })}

        <polygon points={area} fill="url(#revenue-fill)" />
        <polyline
          points={line}
          fill="none"
          stroke="#20a36b"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((point) => (
          <g key={point.label}>
            <circle cx={point.x} cy={point.y} r="3.5" fill="#174d3a" />
            <text
              x={point.x}
              y={CHART_HEIGHT - 8}
              textAnchor="middle"
              fill="#55615b"
              fontSize="11"
            >
              {point.label}
            </text>
          </g>
        ))}
      </svg>
    </figure>
  )
}

function OrderStatusCard() {
  const gradientStops = ORDER_STATUS.map((status, index) => {
    const start = ORDER_STATUS.slice(0, index).reduce((sum, item) => sum + item.share, 0)
    const color = `var(--color-${status.barClassName.replace('bg-', '')})`
    return `${color} ${start}% ${start + status.share}%`
  }).join(', ')

  return (
    <Card className="flex min-w-0 flex-col gap-4 p-5">
      <CardHeader title="Order Status" />
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:gap-5">
        <div
          role="img"
          aria-label={`Order status: ${ORDER_STATUS.map((status) => `${status.label} ${status.share}%`).join(', ')}`}
          className="relative size-28 shrink-0 rounded-full"
          style={{ background: `conic-gradient(${gradientStops})` }}
        >
          <div className="absolute inset-4 flex flex-col items-center justify-center rounded-full bg-surface-container-lowest">
            <span className="text-headline-sm tabular-nums">142</span>
            <span className="text-body-sm text-on-surface-variant">orders</span>
          </div>
        </div>

        <ul className="flex min-w-0 flex-1 flex-col gap-2">
          {ORDER_STATUS.map((status) => (
            <li key={status.label} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-body-md text-on-surface-variant">
                <span aria-hidden="true" className={`size-2 rounded-full ${status.barClassName}`} />
                {status.label}
              </span>
              <span className="font-label text-label-md text-on-surface tabular-nums">{status.share}%</span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  )
}

function RecentOrdersCard() {
  return (
    <TableCard
      title="Recent Orders"
      headerAction={<span className="text-label-md text-on-surface-variant">Demo data</span>}
    >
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
          {RECENT_ORDERS.map((order) => (
            <Tr key={order.id}>
              <Td label="Order" className="font-mono text-mono-md whitespace-nowrap">
                {order.id}
              </Td>
              <Td label="Customer" className="whitespace-nowrap">{order.customer}</Td>
              <Td label="Type" className="text-on-surface-variant">{order.type}</Td>
              <Td label="Items" className="text-right tabular-nums">{order.items}</Td>
              <Td label="Amount" className="text-right tabular-nums">{order.amount}</Td>
              <Td label="Status">
                <Badge tone={order.tone} dot>
                  {order.status}
                </Badge>
              </Td>
              <Td label="Placed" className="text-on-surface-variant whitespace-nowrap">
                {order.time}
              </Td>
            </Tr>
          ))}
        </TBody>
      </Table>
    </TableCard>
  )
}

function PopularDishesCard() {
  return (
    <Card className="flex flex-col gap-4 p-5">
      <CardHeader title="Popular Dishes" />
      <ul className="flex flex-col gap-4">
        {POPULAR_DISHES.map((dish) => (
          <li key={dish.name} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-body-md text-on-surface">{dish.name}</span>
              <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                {dish.orders} orders
              </span>
            </div>
            <Progress value={dish.share} label={`${dish.name} share of orders`} />
          </li>
        ))}
      </ul>
    </Card>
  )
}

function LowStockCard() {
  const tones = { warning: 'text-warning', error: 'text-error', info: 'text-info' }

  return (
    <Card className="flex flex-col gap-4 p-5">
      <CardHeader
        title="Low Stock Alerts"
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

export function DashboardPage() {
  const { accessToken } = useAuth()
  const [range, setRange] = useState('7d')
  const [uncompletedCount, setUncompletedCount] = useState(null)

  useEffect(() => {
    if (!accessToken) return undefined
    let cancelled = false

    orderService
      .listOrders({ uncompleted: 'true', limit: 1 }, accessToken)
      .then((data) => {
        if (!cancelled) setUncompletedCount(data.pagination.total)
      })
      .catch(() => {
        if (!cancelled) setUncompletedCount(null)
      })

    return () => {
      cancelled = true
    }
  }, [accessToken])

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

      <section aria-label="Key Performance Metrics" className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {KPIS.map((kpi) => (
          <StatCard
            key={kpi.label}
            {...kpi}
            value={
              kpi.id === 'uncompleted'
                ? uncompletedCount === null
                  ? '—'
                  : String(uncompletedCount)
                : kpi.value
            }
          />
        ))}
      </section>

      <section aria-label="Revenue and Order Analytics" className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="flex flex-col gap-4 p-5 lg:col-span-2">
          <CardHeader
            title="Revenue Overview"
            description="Daily revenue for the selected range"
            action={<span className="text-label-md text-on-surface-variant">Demo data</span>}
          />
          <RevenueChart series={REVENUE_SERIES} />
        </Card>

        <OrderStatusCard />
      </section>

      <section aria-label="Operational Lists" className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <RecentOrdersCard />
        </div>
        <div className="flex flex-col gap-5">
          <PopularDishesCard />
          <LowStockCard />
        </div>
      </section>
    </>
  )
}
