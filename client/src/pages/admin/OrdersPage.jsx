import { useMemo, useState } from 'react'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Drawer } from '../../components/ui/Drawer.jsx'
import { FilterChips } from '../../components/ui/FilterChips.jsx'
import { Field, Select } from '../../components/ui/Form.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { PageHeader, SearchField } from '../../components/ui/PageHeader.jsx'
import { EmptyState } from '../../components/ui/StatCard.jsx'
import { Table, TableCard, TBody, Td, Th, THead, Tr } from '../../components/ui/Table.jsx'
import { Toast } from '../../components/ui/Toast.jsx'
import { useToast } from '../../hooks/useToast.js'
import { formatMoney } from '../../lib/format.js'
import {
  ORDERS,
  ORDER_STATUSES,
  ORDER_STATUS_FILTERS,
  ORDER_STATUS_TONES,
  ORDER_TYPES,
  PAYMENT_STATUS_TONES,
} from '../../data/orders.js'

const TAX_RATE = 0.08

export function OrdersPage() {
  const [orders, setOrders] = useState(ORDERS)
  const [status, setStatus] = useState('all')
  const [type, setType] = useState('all')
  const [query, setQuery] = useState('')
  const [activeId, setActiveId] = useState(null)
  const [draftStatus, setDraftStatus] = useState(ORDER_STATUSES[0])
  const [receiptOpen, setReceiptOpen] = useState(false)
  const { message, show, dismiss } = useToast()

  const statusOptions = useMemo(
    () =>
      ORDER_STATUS_FILTERS.map((option) => ({
        ...option,
        count:
          option.value === 'all'
            ? orders.length
            : orders.filter((order) => order.status === option.value).length,
      })),
    [orders],
  )

  const visibleOrders = useMemo(() => {
    const term = query.trim().toLowerCase()

    return orders.filter((order) => {
      const matchesStatus = status === 'all' || order.status === status
      const matchesType = type === 'all' || order.type === type
      const matchesQuery =
        !term ||
        order.id.toLowerCase().includes(term) ||
        order.customer.toLowerCase().includes(term)

      return matchesStatus && matchesType && matchesQuery
    })
  }, [orders, status, type, query])

  const activeOrder = orders.find((order) => order.id === activeId) ?? null
  const subtotal = activeOrder
    ? activeOrder.items.reduce((sum, item) => sum + item.qty * item.price, 0)
    : 0

  function openOrder(order) {
    setActiveId(order.id)
    setDraftStatus(order.status)
  }

  function resetFilters() {
    setStatus('all')
    setType('all')
    setQuery('')
  }

  function updateStatus() {
    if (!activeOrder) return

    setOrders((current) =>
      current.map((order) =>
        order.id === activeOrder.id ? { ...order, status: draftStatus } : order,
      ),
    )
    show(`${activeOrder.id} moved to ${draftStatus}`)
  }

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Overview' }, { label: 'Orders' }]}
        title="Orders"
        description="Track incoming dine-in, takeaway, and online delivery orders in real time."
        actions={
          <>
            <div className="flex flex-col gap-1">
              <label htmlFor="orders-type" className="sr-only">
                Filter by order type
              </label>
              <Select
                id="orders-type"
                value={type}
                onChange={(event) => setType(event.target.value)}
                className="w-44 bg-surface-container-lowest"
              >
                {ORDER_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
            <Button variant="outline" icon="download" onClick={() => show('Demo only — CSV export is not wired.')}>
              Export CSV
            </Button>
          </>
        }
      />

      <FilterChips
        label="Order status filters"
        items={statusOptions}
        value={status}
        onChange={setStatus}
      />

      <TableCard
        toolbar={
          <>
            <SearchField
              id="orders-search"
              label="Search orders"
              placeholder="Search by order ID or customer…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="sm:max-w-72"
            />
            <p className="text-body-sm text-on-surface-variant tabular-nums">
              Showing {visibleOrders.length} of {orders.length} demo orders
            </p>
          </>
        }
      >
        {visibleOrders.length === 0 ? (
          <div className="p-4 sm:p-5">
            <EmptyState
              icon="search_off"
              title="No orders match your filters"
              description="Try another status, order type, or search term."
              action={
                <Button variant="outline" size="sm" onClick={resetFilters}>
                  Clear filters
                </Button>
              }
            />
          </div>
        ) : (
          <Table>
            <THead>
              <tr>
                <Th>Order ID</Th>
                <Th>Customer</Th>
                <Th className="md:max-xl:hidden">Order Type</Th>
                <Th className="md:max-xl:hidden text-right">Items</Th>
                <Th className="text-right">Total</Th>
                <Th>Payment</Th>
                <Th>Status</Th>
                <Th className="md:max-xl:hidden">Time</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </THead>
            <TBody>
              {visibleOrders.map((order) => {
                const itemCount = order.items.reduce((sum, item) => sum + item.qty, 0)

                return (
                  <Tr key={order.id} onClick={() => openOrder(order)}>
                    <Td label="Order ID" className="font-mono text-mono-md whitespace-nowrap">
                      {order.id}
                    </Td>
                    <Td label="Customer" className="whitespace-nowrap">{order.customer}</Td>
                    <Td label="Order Type" className="md:max-xl:hidden text-on-surface-variant">
                      {order.type}
                    </Td>
                    <Td
                      label="Items"
                      className="md:max-xl:hidden text-right text-on-surface-variant tabular-nums"
                    >
                      {itemCount}
                    </Td>
                    <Td label="Total" className="text-right tabular-nums">
                      {formatMoney(order.total)}
                    </Td>
                    <Td label="Payment">
                      <Badge tone={PAYMENT_STATUS_TONES[order.paymentStatus]}>
                        {order.paymentStatus}
                      </Badge>
                    </Td>
                    <Td label="Status">
                      <Badge tone={ORDER_STATUS_TONES[order.status]} dot>
                        {order.status}
                      </Badge>
                    </Td>
                    <Td
                      label="Time"
                      className="md:max-xl:hidden text-body-sm text-on-surface-variant whitespace-nowrap"
                    >
                      {order.time}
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
      </TableCard>

      <Drawer
        open={Boolean(activeOrder) && !receiptOpen}
        onClose={() => setActiveId(null)}
        title={activeOrder?.id}
        subtitle={activeOrder ? `${activeOrder.type} · ${activeOrder.table} · ${activeOrder.time}` : undefined}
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
            <section aria-label="Customer information" className="flex flex-col gap-1.5 rounded-md border border-outline bg-surface p-4">
              <h3 className="font-label text-label-sm tracking-wider text-on-surface-variant uppercase">
                Customer Information
              </h3>
              <p className="text-title-md text-on-surface">{activeOrder.customer}</p>
              <p className="text-body-sm text-on-surface-variant">
                {activeOrder.phone} · {activeOrder.email}
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="font-label text-label-sm tracking-wider text-on-surface-variant uppercase">
                Order Items
              </h3>
              <ul className="divide-y divide-outline rounded-md border border-outline bg-surface-container-lowest">
                {activeOrder.items.map((item) => (
                  <li key={item.name} className="flex items-center justify-between gap-3 p-3">
                    <span className="text-title-sm text-on-surface">
                      {item.qty}x {item.name}
                    </span>
                    <span className="text-body-md text-on-surface tabular-nums">
                      {formatMoney(item.qty * item.price)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section aria-label="Payment summary" className="flex flex-col gap-2 rounded-md border border-outline bg-surface p-4">
              <div className="flex items-center justify-between text-body-sm text-on-surface-variant">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatMoney(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-body-sm text-on-surface-variant">
                <span>Tax (8%)</span>
                <span className="tabular-nums">{formatMoney(subtotal * TAX_RATE)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-outline pt-2 text-title-md text-on-surface">
                <span>Total Paid ({activeOrder.method})</span>
                <span className="tabular-nums">{formatMoney(activeOrder.total)}</span>
              </div>
            </section>

            <section className="flex flex-col gap-2">
              <Field id="order-status" label="Update Order Status">
                {(props) => (
                  <div className="flex items-center gap-2">
                    <Select
                      {...props}
                      value={draftStatus}
                      onChange={(event) => setDraftStatus(event.target.value)}
                      className="flex-1"
                    >
                      {ORDER_STATUSES.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </Select>
                    <Button onClick={updateStatus}>Update</Button>
                  </div>
                )}
              </Field>
            </section>
          </div>
        ) : null}
      </Drawer>

      <Modal
        open={receiptOpen && Boolean(activeOrder)}
        onClose={() => setReceiptOpen(false)}
        title="FoodHub Receipt"
        description="Demo receipt — no printer is connected."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setReceiptOpen(false)}>
              Close
            </Button>
            <Button
              icon="print"
              onClick={() => {
                setReceiptOpen(false)
                show('Demo only — receipt was not printed.')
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
              <span>{activeOrder.id}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span>Customer:</span>
              <span>{activeOrder.customer}</span>
            </div>
            <div className="my-1 border-t border-dashed border-outline" />
            {activeOrder.items.map((item) => (
              <div key={item.name} className="flex justify-between gap-3">
                <span>
                  {item.qty}x {item.name}
                </span>
                <span className="tabular-nums">{formatMoney(item.qty * item.price)}</span>
              </div>
            ))}
            <div className="my-1 border-t border-dashed border-outline" />
            <div className="flex justify-between gap-3 font-semibold">
              <span>TOTAL:</span>
              <span className="tabular-nums">{formatMoney(activeOrder.total)}</span>
            </div>
          </div>
        ) : null}
      </Modal>

      <Toast message={message} onDismiss={dismiss} />
    </>
  )
}
