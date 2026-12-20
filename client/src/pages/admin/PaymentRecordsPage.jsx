import { useEffect, useState } from 'react'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Card } from '../../components/ui/Card.jsx'
import { Select } from '../../components/ui/Form.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { PageHeader, SearchField } from '../../components/ui/PageHeader.jsx'
import { EmptyState } from '../../components/ui/StatCard.jsx'
import { Table, TableCard, TBody, Td, Th, THead, Tr } from '../../components/ui/Table.jsx'
import { Pagination } from '../../components/ui/Tabs.jsx'
import { Toast } from '../../components/ui/Toast.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useToast } from '../../hooks/useToast.js'
import { cn } from '../../lib/cn.js'
import { formatMoney, formatShortDate } from '../../lib/format.js'
import {
  PAYMENT_PROVIDER_LABELS,
  PAYMENT_RECORD_RANGE_OPTIONS,
  PAYMENT_RECORD_STATUS_LABELS,
  TRANSACTION_STATUS_TONES,
} from '../../data/payments.js'
import { orderService } from '../../services/order.js'
import { paymentService } from '../../services/payment.js'

const PAGE_SIZE = 10

function SummaryCard({ label, value, subtext, icon, iconClassName }) {
  return (
    <Card className="flex items-center justify-between gap-4 p-5">
      <div className="min-w-0">
        <p className="text-body-sm text-on-surface-variant">{label}</p>
        <p className="mt-1 truncate text-headline-md text-on-surface tabular-nums">{value}</p>
        {subtext ? <p className="mt-1 text-body-sm text-on-surface-variant">{subtext}</p> : null}
      </div>
      <span className={cn('flex size-11 shrink-0 items-center justify-center rounded-base', iconClassName)}>
        <Icon name={icon} size={22} />
      </span>
    </Card>
  )
}

export function PaymentRecordsPage() {
  const { accessToken } = useAuth()
  const { message, show, dismiss } = useToast()

  const [records, setRecords] = useState([])
  const [summary, setSummary] = useState({
    total: 0,
    paid: 0,
    pending: 0,
    failed: 0,
    refunded: 0,
    paidAmount: 0,
  })
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 })
  const [page, setPage] = useState(1)
  const [range, setRange] = useState('all')
  const [provider, setProvider] = useState('')
  const [status, setStatus] = useState('')
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [selected, setSelected] = useState(null)
  const [markingPaidId, setMarkingPaidId] = useState(null)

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

    paymentService
      .listRecords(
        {
          page,
          limit: PAGE_SIZE,
          range,
          provider: provider || undefined,
          status: status || undefined,
          search: search || undefined,
        },
        accessToken,
      )
      .then((data) => {
        if (cancelled) return
        setRecords(data.records)
        setSummary(data.summary)
        setPagination(data.pagination)
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message ?? 'Could not load payment records.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [accessToken, page, range, provider, status, search, reloadKey])

  function reload() {
    setError(null)
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  async function handleMarkCashPaid(record) {
    if (markingPaidId) return
    setMarkingPaidId(record.id)

    try {
      await orderService.markOrderPaid(record.orderId, accessToken)
      show(`Marked ${record.orderNumber} cash payment as paid`)
      setSelected(null)
      reload()
      window.dispatchEvent(new Event('orders:changed'))
    } catch (err) {
      show(err?.message ?? 'Could not mark payment as paid.')
    } finally {
      setMarkingPaidId(null)
    }
  }

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Business Management' }, { label: 'Payment Records' }]}
        title="Payment Records"
        description="Maintain and inspect SSLCommerz and cash payment transactions."
        actions={
          <>
            <label htmlFor="payment-records-range" className="sr-only">
              Date range
            </label>
            <Select
              id="payment-records-range"
              value={range}
              onChange={(event) => {
                setError(null)
                setLoading(true)
                setRange(event.target.value)
                setPage(1)
              }}
              className="w-auto min-w-36 bg-surface-container-lowest"
            >
              {PAYMENT_RECORD_RANGE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </>
        }
      />

      <section
        aria-label="Payment records summary"
        className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4"
      >
        <SummaryCard
          label="Collected (Paid)"
          value={formatMoney(summary.paidAmount ?? 0)}
          subtext={`${summary.paid ?? 0} settled payments`}
          icon="verified"
          iconClassName="bg-secondary-container text-on-secondary-container"
        />
        <SummaryCard
          label="Pending Payments"
          value={String(summary.pending ?? 0)}
          subtext="Awaiting completion or cash"
          icon="schedule"
          iconClassName="bg-warning/15 text-warning"
        />
        <SummaryCard
          label="Failed / Cancelled"
          value={String(summary.failed ?? 0)}
          subtext="Unpaid gateway attempts"
          icon="cancel"
          iconClassName="bg-error-container text-on-error-container"
        />
        <SummaryCard
          label="Refunded"
          value={String(summary.refunded ?? 0)}
          subtext={`${summary.total ?? 0} total records`}
          icon="currency_exchange"
          iconClassName="bg-primary-container text-on-primary-container"
        />
      </section>

      <TableCard
        toolbar={
          <div className="flex w-full flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-title-lg text-on-surface">All Payment Records</h2>
              <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                {pagination.total} total
              </span>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <SearchField
                id="payment-records-search"
                label="Search payment records"
                placeholder="Search order #, transaction ID, bank ref, customer…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="sm:flex-1"
              />
              <div className="flex gap-2">
                <Select
                  aria-label="Filter by provider"
                  value={provider}
                  onChange={(event) => {
                    setError(null)
                    setLoading(true)
                    setProvider(event.target.value)
                    setPage(1)
                  }}
                  className="w-auto min-w-32"
                >
                  <option value="">All providers</option>
                  {Object.entries(PAYMENT_PROVIDER_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
                <Select
                  aria-label="Filter by status"
                  value={status}
                  onChange={(event) => {
                    setError(null)
                    setLoading(true)
                    setStatus(event.target.value)
                    setPage(1)
                  }}
                  className="w-auto min-w-32"
                >
                  <option value="">All statuses</option>
                  {Object.entries(PAYMENT_RECORD_STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </div>
        }
        footer={
          pagination.totalPages > 1 ? (
            <Pagination
              page={pagination.page}
              pageCount={pagination.totalPages}
              onChange={(nextPage) => {
                setError(null)
                setLoading(true)
                setPage(nextPage)
              }}
            />
          ) : null
        }
      >
        {error ? (
          <div className="p-5">
            <EmptyState
              icon="error_outline"
              title="Could not load payment records"
              description={error}
              action={
                <Button variant="secondary" size="sm" onClick={reload}>
                  Retry
                </Button>
              }
            />
          </div>
        ) : loading ? (
          <p role="status" className="p-6 text-center text-body-md text-on-surface-variant">
            Loading payment records…
          </p>
        ) : records.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon="credit_card"
              title="No payment records found"
              description="SSLCommerz and cash payment records will appear here as orders are placed."
            />
          </div>
        ) : (
          <Table>
            <THead>
              <tr>
                <Th>Transaction ID</Th>
                <Th>Order</Th>
                <Th className="md:max-xl:hidden">Customer</Th>
                <Th>Provider / Channel</Th>
                <Th className="text-right">Amount</Th>
                <Th>Status</Th>
                <Th className="md:max-xl:hidden">Date</Th>
                <Th className="text-right">Action</Th>
              </tr>
            </THead>
            <TBody>
              {records.map((record) => (
                <Tr key={record.id}>
                  <Td label="Transaction ID" className="font-mono text-mono-sm whitespace-nowrap">
                    {record.transactionId || '—'}
                  </Td>
                  <Td label="Order" className="font-mono text-mono-md whitespace-nowrap">
                    {record.orderNumber}
                  </Td>
                  <Td label="Customer" className="md:max-xl:hidden">
                    <div className="flex flex-col">
                      <span className="text-on-surface">{record.customerName}</span>
                      <span className="text-body-sm text-on-surface-variant">
                        {record.customerPhone}
                      </span>
                    </div>
                  </Td>
                  <Td label="Provider / Channel" className="text-on-surface-variant">
                    {record.cardType
                      ? `${PAYMENT_PROVIDER_LABELS[record.provider] ?? record.provider} · ${record.cardType}`
                      : PAYMENT_PROVIDER_LABELS[record.provider] ?? record.provider}
                  </Td>
                  <Td label="Amount" className="text-right tabular-nums whitespace-nowrap">
                    {formatMoney(record.amount)}
                  </Td>
                  <Td label="Status">
                    <Badge tone={TRANSACTION_STATUS_TONES[record.status] ?? 'neutral'} dot>
                      {PAYMENT_RECORD_STATUS_LABELS[record.status] ?? record.status}
                    </Badge>
                  </Td>
                  <Td
                    label="Date"
                    className="text-body-sm text-on-surface-variant whitespace-nowrap md:max-xl:hidden"
                  >
                    {formatShortDate(record.paidAt || record.createdAt)}
                  </Td>
                  <Td label="Action" className="text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => setSelected(record)}>
                        Details
                      </Button>
                    </div>
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        )}
      </TableCard>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Payment ${selected.orderNumber}` : 'Payment Details'}
        description="Full gateway and customer metadata for this payment record."
        footer={
          <>
            <Button variant="ghost" onClick={() => setSelected(null)}>
              Close
            </Button>
            {selected &&
            selected.provider === 'cash' &&
            selected.status === 'pending' &&
            selected.orderId ? (
              <Button
                onClick={() => handleMarkCashPaid(selected)}
                disabled={markingPaidId === selected.id}
              >
                {markingPaidId === selected.id ? 'Updating…' : 'Mark Cash Paid'}
              </Button>
            ) : null}
          </>
        }
      >
        {selected ? (
          <dl className="grid grid-cols-1 gap-3 text-body-md sm:grid-cols-2">
            <div>
              <dt className="font-label text-label-sm text-on-surface-variant uppercase">Status</dt>
              <dd className="mt-1">
                <Badge tone={TRANSACTION_STATUS_TONES[selected.status] ?? 'neutral'} dot>
                  {PAYMENT_RECORD_STATUS_LABELS[selected.status] ?? selected.status}
                </Badge>
              </dd>
            </div>
            <div>
              <dt className="font-label text-label-sm text-on-surface-variant uppercase">Amount</dt>
              <dd className="mt-1 text-title-md text-on-surface tabular-nums">
                {formatMoney(selected.amount)} ({selected.currency})
              </dd>
            </div>
            <div>
              <dt className="font-label text-label-sm text-on-surface-variant uppercase">
                Provider
              </dt>
              <dd className="mt-0.5 text-on-surface">
                {PAYMENT_PROVIDER_LABELS[selected.provider] ?? selected.provider}
              </dd>
            </div>
            <div>
              <dt className="font-label text-label-sm text-on-surface-variant uppercase">
                Channel / Card Type
              </dt>
              <dd className="mt-0.5 text-on-surface">{selected.cardType || '—'}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="font-label text-label-sm text-on-surface-variant uppercase">
                Transaction ID (tran_id)
              </dt>
              <dd className="mt-0.5 break-all font-mono text-mono-sm text-on-surface">
                {selected.transactionId || '—'}
              </dd>
            </div>
            <div>
              <dt className="font-label text-label-sm text-on-surface-variant uppercase">
                Validation ID (val_id)
              </dt>
              <dd className="mt-0.5 break-all font-mono text-mono-sm text-on-surface">
                {selected.valId || '—'}
              </dd>
            </div>
            <div>
              <dt className="font-label text-label-sm text-on-surface-variant uppercase">
                Bank Transaction ID
              </dt>
              <dd className="mt-0.5 break-all font-mono text-mono-sm text-on-surface">
                {selected.bankTranId || '—'}
              </dd>
            </div>
            <div>
              <dt className="font-label text-label-sm text-on-surface-variant uppercase">
                Customer
              </dt>
              <dd className="mt-0.5 text-on-surface">
                {selected.customerName} ({selected.customerPhone || '—'})
              </dd>
            </div>
            <div>
              <dt className="font-label text-label-sm text-on-surface-variant uppercase">
                Recorded / Paid
              </dt>
              <dd className="mt-0.5 text-on-surface">
                {formatShortDate(selected.paidAt || selected.createdAt)}
              </dd>
            </div>
          </dl>
        ) : null}
      </Modal>

      <Toast message={message} onDismiss={dismiss} />
    </>
  )
}
