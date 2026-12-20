import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Card } from '../../components/ui/Card.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { EmptyState } from '../../components/ui/StatCard.jsx'
import { Table, TableCard, TBody, Td, Th, THead, Tr } from '../../components/ui/Table.jsx'
import { Pagination } from '../../components/ui/Tabs.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { formatMoney, formatShortDate } from '../../lib/format.js'
import { ROLE_LABELS, initialsFor } from '../../lib/roles.js'
import {
  PAYMENT_PROVIDER_LABELS,
  PAYMENT_RECORD_STATUS_LABELS,
  TRANSACTION_STATUS_TONES,
} from '../../data/payments.js'
import { paymentService } from '../../services/payment.js'

const PAGE_SIZE = 10

export function ProfilePage() {
  const { user, accessToken } = useAuth()
  const [payments, setPayments] = useState([])
  const [summary, setSummary] = useState({ count: 0, totalPaid: 0 })
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!accessToken) return undefined
    let cancelled = false

    paymentService
      .listMyPayments({ page, limit: PAGE_SIZE }, accessToken)
      .then((data) => {
        if (cancelled) return
        setPayments(data.payments)
        setSummary(data.summary)
        setPagination(data.pagination)
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message ?? 'Could not load your payment history.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [accessToken, page, reloadKey])

  const fullName = user ? `${user.first_name} ${user.last_name}`.trim() : 'Account'

  return (
    <section className="mx-auto flex max-w-[1200px] flex-col gap-8 px-4 py-10 sm:px-6 sm:py-12">
      <div className="flex flex-col gap-2">
        <p className="font-label text-label-md tracking-wider text-primary uppercase">
          My Account
        </p>
        <h1 className="text-headline-lg text-on-surface">Profile &amp; Payments</h1>
        <p className="text-body-md text-on-surface-variant">
          Review your account details and track every SSLCommerz and cash payment.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="flex flex-col gap-5 p-6 lg:col-span-4">
          <div className="flex items-center gap-4">
            <span
              aria-hidden="true"
              className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary-container font-label text-title-lg text-on-primary-container"
            >
              {initialsFor(user)}
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-title-lg text-on-surface">{fullName}</h2>
              <Badge tone="info" className="mt-1">
                {ROLE_LABELS[user?.role] ?? user?.role ?? 'Customer'}
              </Badge>
            </div>
          </div>

          <dl className="flex flex-col gap-3 border-t border-outline pt-4 text-body-md">
            <div className="flex items-center gap-3">
              <Icon name="mail" size={18} className="shrink-0 text-on-surface-variant" />
              <dd className="truncate text-on-surface">{user?.email || '—'}</dd>
            </div>
            <div className="flex items-center gap-3">
              <Icon name="call" size={18} className="shrink-0 text-on-surface-variant" />
              <dd className="text-on-surface">{user?.phone_number || '—'}</dd>
            </div>
          </dl>

          <div className="grid grid-cols-2 gap-3 border-t border-outline pt-4">
            <div className="rounded-base bg-surface-container-low p-3">
              <p className="text-body-sm text-on-surface-variant">Total Paid</p>
              <p className="mt-0.5 text-title-md text-on-surface tabular-nums">
                {formatMoney(summary.totalPaid)}
              </p>
            </div>
            <div className="rounded-base bg-surface-container-low p-3">
              <p className="text-body-sm text-on-surface-variant">Payments</p>
              <p className="mt-0.5 text-title-md text-on-surface tabular-nums">
                {summary.count}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-outline pt-4">
            <Link
              to="/my-orders"
              className="inline-flex h-9 items-center gap-1.5 rounded-base border border-outline bg-surface px-3 font-label text-label-md text-on-surface transition-colors motion-state hover:bg-surface-container-low"
            >
              <Icon name="receipt_long" size={16} />
              My Orders
            </Link>
            <Link
              to="/reservations"
              className="inline-flex h-9 items-center gap-1.5 rounded-base border border-outline bg-surface px-3 font-label text-label-md text-on-surface transition-colors motion-state hover:bg-surface-container-low"
            >
              <Icon name="table_restaurant" size={16} />
              My Reservations
            </Link>
          </div>
        </Card>

        <TableCard
          className="lg:col-span-8"
          title="My Payments"
          description="Your SSLCommerz and cash payment records"
          headerAction={
            <span className="font-label text-label-md text-on-surface-variant tabular-nums">
              {pagination.total} total
            </span>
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
                title="Could not load payments"
                description={error}
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setError(null)
                      setLoading(true)
                      setReloadKey((key) => key + 1)
                    }}
                  >
                    Retry
                  </Button>
                }
              />
            </div>
          ) : loading ? (
            <p role="status" className="p-6 text-center text-body-md text-on-surface-variant">
              Loading your payments…
            </p>
          ) : payments.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon="payments"
                title="No payments yet"
                description="Once you place an order, your payment receipts will appear here."
                action={
                  <Link
                    to="/menu"
                    className="inline-flex h-9 items-center rounded-base bg-primary px-4 font-label text-label-md text-on-primary"
                  >
                    Browse Menu
                  </Link>
                }
              />
            </div>
          ) : (
            <Table>
              <THead>
                <tr>
                  <Th>Order</Th>
                  <Th>Transaction ID</Th>
                  <Th>Method</Th>
                  <Th className="text-right">Amount</Th>
                  <Th>Status</Th>
                  <Th>Date</Th>
                </tr>
              </THead>
              <TBody>
                {payments.map((payment) => (
                  <Tr key={payment.id}>
                    <Td label="Order" className="font-mono text-mono-md whitespace-nowrap">
                      {payment.orderNumber}
                    </Td>
                    <Td
                      label="Transaction ID"
                      className="font-mono text-mono-sm text-on-surface-variant whitespace-nowrap"
                    >
                      {payment.transactionId || '—'}
                    </Td>
                    <Td label="Method" className="text-on-surface-variant">
                      {payment.cardType
                        ? `${PAYMENT_PROVIDER_LABELS[payment.provider] ?? payment.provider} · ${payment.cardType}`
                        : PAYMENT_PROVIDER_LABELS[payment.provider] ?? payment.provider}
                    </Td>
                    <Td label="Amount" className="text-right tabular-nums whitespace-nowrap">
                      {formatMoney(payment.amount)}
                    </Td>
                    <Td label="Status">
                      <Badge tone={TRANSACTION_STATUS_TONES[payment.status] ?? 'neutral'} dot>
                        {PAYMENT_RECORD_STATUS_LABELS[payment.status] ?? payment.status}
                      </Badge>
                    </Td>
                    <Td label="Date" className="text-body-sm text-on-surface-variant whitespace-nowrap">
                      {formatShortDate(payment.paidAt || payment.createdAt)}
                    </Td>
                  </Tr>
                ))}
              </TBody>
            </Table>
          )}
        </TableCard>
      </div>
    </section>
  )
}
