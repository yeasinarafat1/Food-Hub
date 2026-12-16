import { useEffect, useState } from 'react'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Drawer } from '../../components/ui/Drawer.jsx'
import { FilterChips } from '../../components/ui/FilterChips.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { PageHeader, SearchField } from '../../components/ui/PageHeader.jsx'
import { EmptyState } from '../../components/ui/StatCard.jsx'
import { Table, TableCard, TBody, Td, Th, THead, Tr } from '../../components/ui/Table.jsx'
import { Toast } from '../../components/ui/Toast.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useToast } from '../../hooks/useToast.js'
import { formatMoney } from '../../lib/format.js'
import {
  ORDER_ACTION_LABELS,
  ORDER_STATUS_FILTERS,
  ORDER_STATUS_META,
  ORDER_STATUS_TRANSITIONS,
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
  formatOrderDateTime,
  orderItemCount,
} from '../../lib/order.js'
import { orderService } from '../../services/order.js'

const PAGE_SIZE = 10

const TYPE_FILTERS = [
  { value: '', label: 'All types' },
  { value: 'dine-in', label: 'Dine-In' },
  { value: 'delivery', label: 'Delivery' },
]

const PAYMENT_FILTERS = [
  { value: '', label: 'All payments' },
  { value: 'pending', label: 'Pending' },
  { value: 'paid', label: 'Paid' },
  { value: 'refunded', label: 'Refunded' },
]

function errorMessage(error) {
  if (error?.errors?.length) {
    return error.errors.map((issue) => issue.message).join(' ')
  }
  return error?.message ?? 'Something went wrong. Please try again.'
}

export function OrdersPage() {
  const { accessToken } = useAuth()
  const { message, show, dismiss } = useToast()

  const [orders, setOrders] = useState([])
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [status, setStatus] = useState('')
  const [type, setType] = useState('')
  const [paymentStatus, setPaymentStatus] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)

  const [activeOrder, setActiveOrder] = useState(null)
  const [receiptOpen, setReceiptOpen] = useState(false)
  const [actionBusy, setActionBusy] = useState(false)
  const [cancelTarget, setCancelTarget] = useState(null)

  useEffect(() => {
    if (!accessToken) return undefined
    let cancelled = false

    orderService
      .listOrders(
        {
          page,
          limit: PAGE_SIZE,
          status: status || undefined,
          type: type || undefined,
          paymentStatus: paymentStatus || undefined,
          search: searchQuery || undefined,
        },
        accessToken,
      )
      .then((data) => {
        if (cancelled) return
        setOrders(data.orders)
        setPagination(data.pagination)
      })
      .catch((loadError) => {
        if (!cancelled) setError(errorMessage(loadError))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [accessToken, page, status, type, paymentStatus, searchQuery, reloadKey])

  useEffect(() => {
    const next = searchInput.trim()
    if (next === searchQuery) return undefined

    const timer = setTimeout(() => {
      setLoading(true)
      setError(null)
      setSearchQuery(next)
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput, searchQuery])

  function reloadOrders() {
    setLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }

  function changeFilter(kind, value) {
    const current = kind === 'status' ? status : kind === 'type' ? type : paymentStatus
    if (current === value && page === 1) return

    setLoading(true)
    setError(null)
    if (kind === 'status') setStatus(value)
    else if (kind === 'type') setType(value)
    else setPaymentStatus(value)
    setPage(1)
  }

  function changePage(nextPage) {
    setLoading(true)
    setError(null)
    setPage(nextPage)
  }

  function clearFilters() {
    setLoading(true)
    setError(null)
    setStatus('')
    setType('')
    setPaymentStatus('')
    setSearchInput('')
    setSearchQuery('')
    setPage(1)
  }

  function openOrder(order) {
    setActiveOrder(order)
  }

  async function performStatusChange(order, nextStatus) {
    if (actionBusy) return
    setActionBusy(true)

    try {
      const { order: updated } = await orderService.updateOrderStatus(
        order.id,
        nextStatus,
        accessToken,
      )
      show(`${updated.orderNumber} marked ${ORDER_STATUS_META[nextStatus]?.label ?? nextStatus}`)
      setActiveOrder((current) => (current?.id === updated.id ? updated : current))
      setCancelTarget(null)
      window.dispatchEvent(new Event('orders:changed'))
      reloadOrders()
    } catch (actionError) {
      show(errorMessage(actionError))
      setCancelTarget(null)
    } finally {
      setActionBusy(false)
    }
  }

  function handleStatusAction(order, nextStatus) {
    if (nextStatus === 'cancelled') {
      setCancelTarget(order)
      return
    }
    performStatusChange(order, nextStatus)
  }

  async function markPaid(order) {
    if (actionBusy) return
    setActionBusy(true)

    try {
      const { order: updated } = await orderService.markOrderPaid(order.id, accessToken)
      show(`${updated.orderNumber} payment marked as paid`)
      setActiveOrder((current) => (current?.id === updated.id ? updated : current))
      window.dispatchEvent(new Event('orders:changed'))
      reloadOrders()
    } catch (actionError) {
      show(errorMessage(actionError))
    } finally {
      setActionBusy(false)
    }
  }

  const hasFilters = Boolean(status || type || paymentStatus || searchQuery)

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Overview' }, { label: 'Orders' }]}
        title="Orders"
        description="Track incoming dine-in and delivery orders, payments, and kitchen status in real time."
        actions={
          <Button variant="outline" icon="refresh" onClick={reloadOrders}>
            Refresh
          </Button>
        }
      />

      <div className="flex flex-col gap-4">
        <FilterChips
          label="Order status filters"
          items={ORDER_STATUS_FILTERS}
          value={status}
          onChange={(value) => changeFilter('status', value)}
        />

        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="orders-type" className="font-label text-label-md text-on-surface">
              Order type
            </label>
            <select
              id="orders-type"
              value={type}
              onChange={(event) => changeFilter('type', event.target.value)}
              className="min-h-11 rounded-base border border-outline bg-surface-container-lowest px-3 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            >
              {TYPE_FILTERS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="orders-payment" className="font-label text-label-md text-on-surface">
              Payment
            </label>
            <select
              id="orders-payment"
              value={paymentStatus}
              onChange={(event) => changeFilter('paymentStatus', event.target.value)}
              className="min-h-11 rounded-base border border-outline bg-surface-container-lowest px-3 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            >
              {PAYMENT_FILTERS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <TableCard
        toolbar={
          <>
            <SearchField
              id="orders-search"
              label="Search orders"
              placeholder="Search by order number, name or phone…"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              className="sm:max-w-80"
            />
            <p className="text-body-sm text-on-surface-variant tabular-nums">
              {pagination.total} {pagination.total === 1 ? 'order' : 'orders'}
            </p>
          </>
        }
      >
        {loading ? (
          <div className="p-4 sm:p-5">
            <p role="status" className="text-center text-body-md text-on-surface-variant">
              Loading orders…
            </p>
          </div>
        ) : error ? (
          <div className="p-4 sm:p-5">
            <EmptyState
              icon="cloud_off"
              title="Could not load orders"
              description={error}
              action={
                <Button variant="outline" size="sm" onClick={reloadOrders}>
                  Try again
                </Button>
              }
            />
          </div>
        ) : orders.length === 0 ? (
          <div className="p-4 sm:p-5">
            <EmptyState
              icon="search_off"
              title="No orders found"
              description={
                hasFilters
                  ? 'Try another status, type, payment state, or search term.'
                  : 'New customer orders will appear here.'
              }
              action={
                hasFilters ? (
                  <Button variant="outline" size="sm" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <Table>
            <THead>
              <tr>
                <Th>Order</Th>
                <Th>Customer</Th>
                <Th className="md:max-xl:hidden">Type</Th>
                <Th className="md:max-xl:hidden text-right">Items</Th>
                <Th className="text-right">Total</Th>
                <Th>Payment</Th>
                <Th>Status</Th>
                <Th className="md:max-xl:hidden">Placed</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </THead>
            <TBody>
              {orders.map((order) => {
                const statusMeta = ORDER_STATUS_META[order.status] ?? {
                  label: order.status,
                  tone: 'neutral',
                }
                const paymentMeta = PAYMENT_STATUS_META[order.payment.status] ?? {
                  label: order.payment.status,
                  tone: 'neutral',
                }

                return (
                  <Tr key={order.id} onClick={() => openOrder(order)}>
                    <Td label="Order" className="font-mono text-mono-md whitespace-nowrap">
                      {order.orderNumber}
                    </Td>
                    <Td label="Customer" className="whitespace-nowrap">
                      {order.customerName}
                    </Td>
                    <Td label="Type" className="md:max-xl:hidden text-on-surface-variant">
                      {ORDER_TYPE_LABELS[order.type] ?? order.type}
                    </Td>
                    <Td
                      label="Items"
                      className="md:max-xl:hidden text-right text-on-surface-variant tabular-nums"
                    >
                      {orderItemCount(order)}
                    </Td>
                    <Td label="Total" className="text-right tabular-nums">
                      {formatMoney(order.total)}
                    </Td>
                    <Td label="Payment">
                      <Badge tone={paymentMeta.tone}>
                        {PAYMENT_METHOD_LABELS[order.payment.method] ?? order.payment.method} ·{' '}
                        {paymentMeta.label}
                      </Badge>
                    </Td>
                    <Td label="Status">
                      <Badge tone={statusMeta.tone} dot>
                        {statusMeta.label}
                      </Badge>
                    </Td>
                    <Td
                      label="Placed"
                      className="md:max-xl:hidden text-body-sm text-on-surface-variant whitespace-nowrap"
                    >
                      {formatOrderDateTime(order.createdAt)}
                    </Td>
                    <Td label="Actions" className="text-right">
                      <Button variant="outline" size="sm" onClick={() => openOrder(order)}>
                        View
                      </Button>
                    </Td>
                  </Tr>
                )
              })}
            </TBody>
          </Table>
        )}

        {!loading && !error && pagination.total > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline px-4 py-3 sm:px-5">
            <p className="text-body-sm text-on-surface-variant tabular-nums">
              Page {pagination.page} of {pagination.totalPages} · {pagination.total}{' '}
              {pagination.total === 1 ? 'order' : 'orders'}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => changePage(Math.max(1, page - 1))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pagination.totalPages}
                onClick={() => changePage(page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        ) : null}
      </TableCard>

      <Drawer
        open={Boolean(activeOrder) && !receiptOpen}
        onClose={() => setActiveOrder(null)}
        title={activeOrder?.orderNumber}
        subtitle={
          activeOrder
            ? `${ORDER_TYPE_LABELS[activeOrder.type] ?? activeOrder.type}${
                activeOrder.type === 'dine-in' && activeOrder.table
                  ? ` · Table ${activeOrder.table.number}`
                  : ''
              } · ${formatOrderDateTime(activeOrder.createdAt)}`
            : undefined
        }
        monoTitle
        footer={
          <Button
            variant="outline"
            icon="print"
            className="w-full"
            onClick={() => setReceiptOpen(true)}
          >
            Printable Receipt
          </Button>
        }
      >
        {activeOrder ? (
          <div className="flex flex-col gap-5">
            <section
              aria-label="Customer information"
              className="flex flex-col gap-1.5 rounded-md border border-outline bg-surface p-4"
            >
              <h3 className="font-label text-label-sm tracking-wider text-on-surface-variant uppercase">
                Customer Information
              </h3>
              <p className="text-title-md text-on-surface">{activeOrder.customerName}</p>
              <p className="text-body-sm text-on-surface-variant">
                {activeOrder.customerPhone}
                {activeOrder.customerEmail ? ` · ${activeOrder.customerEmail}` : ''}
              </p>
              {activeOrder.type === 'delivery' && activeOrder.deliveryAddress ? (
                <p className="text-body-sm text-on-surface-variant">
                  Deliver to: {activeOrder.deliveryAddress.street},{' '}
                  {activeOrder.deliveryAddress.city}
                  {activeOrder.deliveryAddress.area
                    ? `, ${activeOrder.deliveryAddress.area}`
                    : ''}
                  {activeOrder.deliveryAddress.note
                    ? ` — ${activeOrder.deliveryAddress.note}`
                    : ''}
                </p>
              ) : null}
              {activeOrder.type === 'dine-in' && activeOrder.table ? (
                <p className="text-body-sm text-on-surface-variant">
                  Table {activeOrder.table.number} ({activeOrder.table.seats} seats)
                </p>
              ) : null}
              {activeOrder.notes ? (
                <p className="text-body-sm text-on-surface-variant italic">
                  Note: {activeOrder.notes}
                </p>
              ) : null}
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="font-label text-label-sm tracking-wider text-on-surface-variant uppercase">
                Order Items
              </h3>
              <ul className="divide-y divide-outline rounded-md border border-outline bg-surface-container-lowest">
                {activeOrder.items.map((item, index) => (
                  <li
                    key={`${item.menuItem ?? item.name}-${index}`}
                    className="flex items-start justify-between gap-3 p-3"
                  >
                    <span>
                      <span className="block text-title-sm text-on-surface">
                        {item.quantity}x {item.name}
                      </span>
                      {item.options?.length ? (
                        <span className="block text-body-sm text-on-surface-variant">
                          {item.options.join(' · ')}
                        </span>
                      ) : null}
                      <span className="block text-body-sm text-on-surface-variant tabular-nums">
                        {formatMoney(item.unitPrice)} each
                      </span>
                    </span>
                    <span className="text-body-md text-on-surface tabular-nums">
                      {formatMoney(item.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section
              aria-label="Payment summary"
              className="flex flex-col gap-2 rounded-md border border-outline bg-surface p-4"
            >
              <div className="flex items-center justify-between text-body-sm text-on-surface-variant">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatMoney(activeOrder.subtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-body-sm text-on-surface-variant">
                <span>Tax</span>
                <span className="tabular-nums">{formatMoney(activeOrder.taxAmount)}</span>
              </div>
              <div className="flex items-center justify-between text-body-sm text-on-surface-variant">
                <span>Service charge</span>
                <span className="tabular-nums">{formatMoney(activeOrder.serviceCharge)}</span>
              </div>
              {activeOrder.deliveryFee > 0 ? (
                <div className="flex items-center justify-between text-body-sm text-on-surface-variant">
                  <span>Delivery fee</span>
                  <span className="tabular-nums">{formatMoney(activeOrder.deliveryFee)}</span>
                </div>
              ) : null}
              <div className="flex items-center justify-between border-t border-outline pt-2 text-title-md text-on-surface">
                <span>Total</span>
                <span className="tabular-nums">{formatMoney(activeOrder.total)}</span>
              </div>
            </section>

            <section
              aria-label="Payment details"
              className="flex flex-col gap-3 rounded-md border border-outline bg-surface p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-label text-label-sm tracking-wider text-on-surface-variant uppercase">
                  Payment
                </h3>
                <Badge
                  tone={
                    PAYMENT_STATUS_META[activeOrder.payment.status]?.tone ?? 'neutral'
                  }
                >
                  {PAYMENT_METHOD_LABELS[activeOrder.payment.method] ??
                    activeOrder.payment.method}{' '}
                  ·{' '}
                  {PAYMENT_STATUS_META[activeOrder.payment.status]?.label ??
                    activeOrder.payment.status}
                </Badge>
              </div>
              {activeOrder.payment.transactionId ? (
                <p className="text-body-sm break-all text-on-surface-variant">
                  Fake transaction: {activeOrder.payment.transactionId}
                </p>
              ) : null}
              {activeOrder.payment.refundId ? (
                <p className="text-body-sm break-all text-on-surface-variant">
                  Fake refund: {activeOrder.payment.refundId}
                </p>
              ) : null}
              {activeOrder.payment.status === 'pending' &&
              activeOrder.payment.method === 'cash' &&
              activeOrder.status !== 'cancelled' ? (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={actionBusy}
                  onClick={() => markPaid(activeOrder)}
                  className="self-start"
                >
                  Mark Cash Paid
                </Button>
              ) : null}
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="font-label text-label-sm tracking-wider text-on-surface-variant uppercase">
                Update Order Status
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                {(ORDER_STATUS_TRANSITIONS[activeOrder.status] ?? []).map((nextStatus) => (
                  <Button
                    key={nextStatus}
                    size="sm"
                    variant={nextStatus === 'cancelled' ? 'danger' : 'outline'}
                    disabled={actionBusy}
                    onClick={() => handleStatusAction(activeOrder, nextStatus)}
                  >
                    {ORDER_ACTION_LABELS[nextStatus] ?? nextStatus}
                  </Button>
                ))}
              </div>
              {(ORDER_STATUS_TRANSITIONS[activeOrder.status] ?? []).length === 0 ? (
                <p className="text-body-sm text-on-surface-variant">
                  This order is {activeOrder.status}; no further status changes are available.
                </p>
              ) : null}
            </section>
          </div>
        ) : null}
      </Drawer>

      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel order?"
        description={
          cancelTarget
            ? `Cancel ${cancelTarget.orderNumber} for ${cancelTarget.customerName}?${
                cancelTarget.payment.status === 'paid'
                  ? ' It was paid — a fake refund will be issued automatically.'
                  : ''
              }`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCancelTarget(null)}>
              Keep order
            </Button>
            <Button
              variant="danger"
              disabled={actionBusy}
              onClick={() => cancelTarget && performStatusChange(cancelTarget, 'cancelled')}
            >
              {actionBusy ? 'Cancelling…' : 'Cancel Order'}
            </Button>
          </>
        }
      />

      <Modal
        open={receiptOpen && Boolean(activeOrder)}
        onClose={() => setReceiptOpen(false)}
        title="FoodHub Receipt"
        description={activeOrder ? activeOrder.orderNumber : undefined}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setReceiptOpen(false)}>
              Close
            </Button>
            <Button
              icon="print"
              onClick={() => {
                if (typeof window !== 'undefined' && typeof window.print === 'function') {
                  window.print()
                }
              }}
            >
              Print Receipt
            </Button>
          </>
        }
      >
        {activeOrder ? (
          <div className="flex flex-col gap-2 font-mono text-mono-md text-on-surface">
            <div className="flex justify-between gap-3">
              <span>Order:</span>
              <span>{activeOrder.orderNumber}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span>Customer:</span>
              <span>{activeOrder.customerName}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span>Type:</span>
              <span>
                {ORDER_TYPE_LABELS[activeOrder.type] ?? activeOrder.type}
                {activeOrder.type === 'dine-in' && activeOrder.table
                  ? ` · Table ${activeOrder.table.number}`
                  : ''}
              </span>
            </div>
            <div className="my-1 border-t border-dashed border-outline" />
            {activeOrder.items.map((item, index) => (
              <div
                key={`${item.menuItem ?? item.name}-${index}`}
                className="flex justify-between gap-3"
              >
                <span>
                  {item.quantity}x {item.name}
                  {item.options?.length ? ` (${item.options.join(', ')})` : ''}
                </span>
                <span className="tabular-nums">{formatMoney(item.lineTotal)}</span>
              </div>
            ))}
            <div className="my-1 border-t border-dashed border-outline" />
            <div className="flex justify-between gap-3">
              <span>Subtotal:</span>
              <span className="tabular-nums">{formatMoney(activeOrder.subtotal)}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span>Tax:</span>
              <span className="tabular-nums">{formatMoney(activeOrder.taxAmount)}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span>Service charge:</span>
              <span className="tabular-nums">{formatMoney(activeOrder.serviceCharge)}</span>
            </div>
            {activeOrder.deliveryFee > 0 ? (
              <div className="flex justify-between gap-3">
                <span>Delivery fee:</span>
                <span className="tabular-nums">{formatMoney(activeOrder.deliveryFee)}</span>
              </div>
            ) : null}
            <div className="flex justify-between gap-3 font-semibold">
              <span>TOTAL:</span>
              <span className="tabular-nums">{formatMoney(activeOrder.total)}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span>Payment:</span>
              <span>
                {PAYMENT_METHOD_LABELS[activeOrder.payment.method] ?? activeOrder.payment.method}{' '}
                ({PAYMENT_STATUS_META[activeOrder.payment.status]?.label ??
                  activeOrder.payment.status})
              </span>
            </div>
          </div>
        ) : null}
      </Modal>

      <Toast message={message} onDismiss={dismiss} />
    </>
  )
}
