import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Card } from '../../components/ui/Card.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { cn } from '../../lib/cn.js'
import { formatMoney } from '../../lib/format.js'
import {
  ORDER_STATUS_META,
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
  formatOrderDateTime,
} from '../../lib/order.js'
import { orderService } from '../../services/order.js'

const STEP_STYLES = {
  done: 'bg-secondary text-on-secondary',
  current: 'bg-primary text-on-primary',
  pending: 'bg-surface-container text-on-surface-variant',
}

const ORDER_FLOW = [
  { key: 'pending', label: 'Order Placed', icon: 'receipt_long' },
  { key: 'confirmed', label: 'Confirmed', icon: 'task_alt' },
  { key: 'preparing', label: 'Preparing', icon: 'restaurant' },
  { key: 'ready', label: 'Ready', icon: 'takeout_dining' },
  { key: 'completed', label: 'Completed', icon: 'check_circle' },
]

function CustomerOrderCard({ order }) {
  const statusMeta = ORDER_STATUS_META[order.status] ?? {
    label: order.status,
    tone: 'neutral',
  }
  const paymentMeta = PAYMENT_STATUS_META[order.payment.status] ?? {
    label: order.payment.status,
    tone: 'neutral',
  }
  const currentIndex = ORDER_FLOW.findIndex((step) => step.key === order.status)

  return (
    <Card className="flex flex-col gap-5 p-6 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-outline pb-4">
        <div>
          <p className="font-mono text-mono-md text-primary tabular-nums">
            {order.orderNumber} · {ORDER_TYPE_LABELS[order.type] ?? order.type}
            {order.type === 'dine-in' && order.table ? ` (Table ${order.table.number})` : ''}
          </p>
          <p className="mt-1 text-body-sm text-on-surface-variant">
            {formatOrderDateTime(order.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={paymentMeta.tone}>
            {PAYMENT_METHOD_LABELS[order.payment.method] ?? order.payment.method} ·{' '}
            {paymentMeta.label}
          </Badge>
          <Badge tone={statusMeta.tone} dot>
            {statusMeta.label}
          </Badge>
        </div>
      </div>

      {order.status === 'cancelled' ? (
        <p className="rounded-base bg-error-container px-4 py-3 text-body-sm text-on-error-container">
          This order was cancelled.
          {order.payment.status === 'refunded'
            ? ` Payment refunded (${order.payment.refundId || 'fake refund'}).`
            : ''}
        </p>
      ) : (
        <ol className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {ORDER_FLOW.map((step, index) => {
            const done = index < currentIndex || order.status === 'completed'
            const current = index === currentIndex && order.status !== 'completed'
            const state = done ? 'done' : current ? 'current' : 'pending'
            const label =
              step.key === 'ready' && order.type === 'delivery' ? 'Out for Delivery' : step.label

            return (
              <li key={step.key} className="flex items-center gap-3">
                <span
                  className={cn(
                    'flex size-9 shrink-0 items-center justify-center rounded-full',
                    STEP_STYLES[state],
                  )}
                >
                  <Icon name={done ? 'check' : step.icon} size={18} />
                </span>
                <p
                  className={cn(
                    'text-title-sm',
                    state === 'pending' ? 'text-on-surface-variant' : 'text-on-surface',
                  )}
                >
                  {label}
                </p>
              </li>
            )
          })}
        </ol>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <ul className="flex min-w-0 flex-1 flex-col divide-y divide-outline rounded-base border border-outline bg-surface px-3">
          {order.items.map((item, index) => (
            <li
              key={`${item.menuItem ?? item.name}-${index}`}
              className="flex items-start justify-between gap-3 py-2.5 text-body-sm"
            >
              <span>
                <span className="text-on-surface">
                  {item.quantity}x {item.name}
                </span>
                {item.options?.length ? (
                  <span className="block text-on-surface-variant">{item.options.join(' · ')}</span>
                ) : null}
              </span>
              <span className="text-on-surface tabular-nums">{formatMoney(item.lineTotal)}</span>
            </li>
          ))}
        </ul>

        <div className="flex w-full flex-col gap-1.5 rounded-base border border-outline bg-surface p-4 text-body-sm sm:w-64">
          <div className="flex justify-between text-on-surface-variant">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatMoney(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-on-surface-variant">
            <span>Tax</span>
            <span className="tabular-nums">{formatMoney(order.taxAmount)}</span>
          </div>
          <div className="flex justify-between text-on-surface-variant">
            <span>Service charge</span>
            <span className="tabular-nums">{formatMoney(order.serviceCharge)}</span>
          </div>
          {order.deliveryFee > 0 ? (
            <div className="flex justify-between text-on-surface-variant">
              <span>Delivery fee</span>
              <span className="tabular-nums">{formatMoney(order.deliveryFee)}</span>
            </div>
          ) : null}
          <div className="flex justify-between border-t border-outline pt-2 text-title-md text-on-surface">
            <span>Total</span>
            <span className="text-primary tabular-nums">{formatMoney(order.total)}</span>
          </div>
        </div>
      </div>

      {order.type === 'delivery' && order.deliveryAddress ? (
        <p className="text-body-sm text-on-surface-variant">
          Deliver to: {order.deliveryAddress.street}, {order.deliveryAddress.city}
          {order.deliveryAddress.area ? `, ${order.deliveryAddress.area}` : ''}
        </p>
      ) : null}
    </Card>
  )
}

export function OrdersPage() {
  const { accessToken } = useAuth()
  const [ordersKey, setOrdersKey] = useState(0)
  const [ordersState, setOrdersState] = useState({ key: null, orders: [], error: null })

  const ordersRequestKey = `${accessToken ?? ''}|${ordersKey}`

  useEffect(() => {
    if (!accessToken) return undefined
    let cancelled = false

    orderService
      .listMyOrders(accessToken)
      .then((orders) => {
        if (!cancelled) setOrdersState({ key: ordersRequestKey, orders, error: null })
      })
      .catch((error) => {
        if (!cancelled) {
          setOrdersState({
            key: ordersRequestKey,
            orders: [],
            error: error?.message ?? 'Could not load your orders.',
          })
        }
      })

    return () => {
      cancelled = true
    }
  }, [accessToken, ordersRequestKey])

  const ordersLoading = Boolean(accessToken) && ordersState.key !== ordersRequestKey
  const orders = ordersState.key === ordersRequestKey ? ordersState.orders : []
  const ordersError = ordersState.key === ordersRequestKey ? ordersState.error : null

  return (
    <section className="mx-auto flex max-w-[1200px] flex-col gap-8 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-label text-label-md tracking-widest text-primary uppercase">
            Live Kitchen Updates
          </p>
          <h1 className="mt-1 text-headline-lg text-on-surface">My Orders</h1>
        </div>
        <Button
          variant="outline"
          size="sm"
          icon="refresh"
          onClick={() => setOrdersKey((key) => key + 1)}
        >
          Refresh
        </Button>
      </div>

      {ordersLoading ? (
        <p
          role="status"
          className="rounded-md border border-outline bg-surface-container-lowest p-8 text-center text-body-md text-on-surface-variant shadow-card"
        >
          Loading your orders…
        </p>
      ) : ordersError ? (
        <Card className="flex flex-col items-start gap-3 p-6">
          <p role="alert" className="text-body-md text-on-error-container">
            {ordersError}
          </p>
          <Button variant="outline" size="sm" onClick={() => setOrdersKey((key) => key + 1)}>
            Try again
          </Button>
        </Card>
      ) : orders.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 p-8 text-center">
          <Icon name="receipt_long" size={44} className="text-primary/30" />
          <h2 className="text-title-lg text-on-surface">No orders yet</h2>
          <p className="max-w-md text-body-md text-on-surface-variant">
            Browse the menu and place an order — it will show up here with live status updates.
          </p>
          <Link to="/menu">
            <Button>Browse Menu</Button>
          </Link>
        </Card>
      ) : (
        orders.map((order) => <CustomerOrderCard key={order.id} order={order} />)
      )}
    </section>
  )
}
