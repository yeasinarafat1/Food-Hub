import { useEffect, useState } from 'react'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Card, CardHeader } from '../../components/ui/Card.jsx'
import { Field, Input, Select, Textarea } from '../../components/ui/Form.jsx'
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
import { cn } from '../../lib/cn.js'
import { formatMoney, formatShortDate } from '../../lib/format.js'
import { expenseService } from '../../services/expense.js'
import { paymentService } from '../../services/payment.js'
import {
  EXPENSE_CATEGORY_LABELS,
  EXPENSE_CATEGORY_OPTIONS,
  PAYMENT_METHOD_BAR_CLASSES,
  PAYMENT_METHOD_LABELS,
  PAYMENT_RANGE_OPTIONS,
  PAYMENT_STATUS_LABELS,
  TRANSACTION_STATUS_TONES,
} from '../../data/payments.js'

const PAGE_SIZE = 10

function todayInputValue() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function toDateInputValue(iso) {
  if (!iso) return todayInputValue()
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return todayInputValue()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatSignedMoney(value) {
  if (value < 0) return `-${formatMoney(Math.abs(value))}`
  return formatMoney(value)
}

function errorMessage(error) {
  if (error?.errors?.length) {
    return error.errors.map((issue) => issue.message).join(' ')
  }
  return error?.message ?? 'Something went wrong. Please try again.'
}

function SummaryCard({ label, value, subtext, icon, iconClassName, valueClassName }) {
  return (
    <Card className="flex items-center justify-between gap-4 p-5">
      <div className="min-w-0">
        <p className="text-body-sm text-on-surface-variant">{label}</p>
        <p className={cn('mt-1 truncate text-headline-md text-on-surface tabular-nums', valueClassName)}>
          {value}
        </p>
        {subtext ? <p className="mt-1 text-body-sm text-on-surface-variant">{subtext}</p> : null}
      </div>
      <span className={cn('flex size-11 shrink-0 items-center justify-center rounded-base', iconClassName)}>
        <Icon name={icon} size={22} />
      </span>
    </Card>
  )
}

export function PaymentsPage() {
  const { accessToken } = useAuth()
  const { message, show, dismiss } = useToast()

  const [range, setRange] = useState('30d')
  const [reloadKey, setReloadKey] = useState(0)

  // Summary state
  const [summary, setSummary] = useState(null)
  const [summaryLoading, setSummaryLoading] = useState(true)
  const [summaryError, setSummaryError] = useState(null)

  // Transactions state
  const [transactions, setTransactions] = useState([])
  const [txPagination, setTxPagination] = useState({ page: 1, total: 0, totalPages: 1 })
  const [txPage, setTxPage] = useState(1)
  const [txMethod, setTxMethod] = useState('')
  const [txStatus, setTxStatus] = useState('')
  const [txQuery, setTxQuery] = useState('')
  const [txSearch, setTxSearch] = useState('')
  const [txLoading, setTxLoading] = useState(true)
  const [txError, setTxError] = useState(null)

  // Expenses state
  const [expenses, setExpenses] = useState([])
  const [expPagination, setExpPagination] = useState({ page: 1, total: 0, totalPages: 1 })
  const [expPage, setExpPage] = useState(1)
  const [expCategory, setExpCategory] = useState('')
  const [expQuery, setExpQuery] = useState('')
  const [expSearch, setExpSearch] = useState('')
  const [expLoading, setExpLoading] = useState(true)
  const [expError, setExpError] = useState(null)

  // Expense form modal (create / edit)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState(null)

  // Delete confirm modal
  const [deleting, setDeleting] = useState(null)
  const [deletingBusy, setDeletingBusy] = useState(false)

  // Debounce transactions search
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = txQuery.trim()
      if (next === txSearch) return
      setTxError(null)
      setTxLoading(true)
      setTxSearch(next)
      setTxPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [txQuery, txSearch])

  // Debounce expenses search
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = expQuery.trim()
      if (next === expSearch) return
      setExpError(null)
      setExpLoading(true)
      setExpSearch(next)
      setExpPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [expQuery, expSearch])

  // Fetch summary
  useEffect(() => {
    if (!accessToken) return undefined
    let cancelled = false

    paymentService
      .getSummary({ range }, accessToken)
      .then((data) => {
        if (!cancelled) setSummary(data)
      })
      .catch((err) => {
        if (!cancelled) setSummaryError(errorMessage(err))
      })
      .finally(() => {
        if (!cancelled) setSummaryLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [accessToken, range, reloadKey])

  // Fetch transactions
  useEffect(() => {
    if (!accessToken) return undefined
    let cancelled = false

    paymentService
      .listTransactions(
        {
          page: txPage,
          limit: PAGE_SIZE,
          range,
          method: txMethod || undefined,
          status: txStatus || undefined,
          search: txSearch || undefined,
        },
        accessToken,
      )
      .then((data) => {
        if (cancelled) return
        setTransactions(data.transactions)
        setTxPagination(data.pagination)
      })
      .catch((err) => {
        if (!cancelled) setTxError(errorMessage(err))
      })
      .finally(() => {
        if (!cancelled) setTxLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [accessToken, range, txPage, txMethod, txStatus, txSearch, reloadKey])

  // Fetch expenses
  useEffect(() => {
    if (!accessToken) return undefined
    let cancelled = false

    expenseService
      .listExpenses(
        {
          page: expPage,
          limit: PAGE_SIZE,
          range,
          category: expCategory || undefined,
          search: expSearch || undefined,
        },
        accessToken,
      )
      .then((data) => {
        if (cancelled) return
        setExpenses(data.expenses)
        setExpPagination(data.pagination)
      })
      .catch((err) => {
        if (!cancelled) setExpError(errorMessage(err))
      })
      .finally(() => {
        if (!cancelled) setExpLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [accessToken, range, expPage, expCategory, expSearch, reloadKey])

  function changeRange(nextRange) {
    if (nextRange === range) return
    setRange(nextRange)
    setSummaryLoading(true)
    setSummaryError(null)
    setTxLoading(true)
    setTxError(null)
    setTxPage(1)
    setExpLoading(true)
    setExpError(null)
    setExpPage(1)
  }

  function refreshExpensesAndSummary() {
    setSummaryLoading(true)
    setSummaryError(null)
    setExpLoading(true)
    setExpError(null)
    setReloadKey((key) => key + 1)
  }

  function openAddModal() {
    setEditing(null)
    setFormError(null)
    setFormOpen(true)
  }

  function openEditModal(expense) {
    setEditing(expense)
    setFormError(null)
    setFormOpen(true)
  }

  function closeFormModal() {
    if (submitting) return
    setFormOpen(false)
    setEditing(null)
    setFormError(null)
  }

  async function handleExpenseSubmit(event) {
    event.preventDefault()
    if (submitting) return

    const formData = new FormData(event.currentTarget)
    const title = String(formData.get('title') ?? '').trim()
    const category = String(formData.get('category') ?? 'ingredients')
    const amount = Number(formData.get('amount'))
    const date = String(formData.get('date') ?? '').trim()
    const note = String(formData.get('note') ?? '').trim()

    if (!title || !Number.isFinite(amount) || amount <= 0) {
      setFormError('Enter a valid title and an amount greater than ৳0.00.')
      return
    }

    setSubmitting(true)
    setFormError(null)

    try {
      if (editing) {
        const result = await expenseService.updateExpense(
          editing.id,
          { title, category, amount, date, note },
          accessToken,
        )
        show(`Updated "${result.expense.title}"`)
      } else {
        const result = await expenseService.createExpense(
          { title, category, amount, date, note },
          accessToken,
        )
        show(`Added "${result.expense.title}"`)
        setExpPage(1)
      }
      setFormOpen(false)
      setEditing(null)
      refreshExpensesAndSummary()
    } catch (err) {
      setFormError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function confirmDeleteExpense() {
    if (!deleting || deletingBusy) return
    setDeletingBusy(true)

    try {
      await expenseService.deleteExpense(deleting.id, accessToken)
      show(`Deleted "${deleting.title}"`)
      setDeleting(null)
      if (expenses.length === 1 && expPage > 1) {
        setExpPage(expPage - 1)
      }
      refreshExpensesAndSummary()
    } catch (err) {
      show(errorMessage(err))
    } finally {
      setDeletingBusy(false)
    }
  }

  const methods = summary?.methods ?? [
    { method: 'card', amount: 0, share: 0 },
    { method: 'online', amount: 0, share: 0 },
    { method: 'cash', amount: 0, share: 0 },
  ]
  const hasPaidRevenue = (summary?.revenue ?? 0) > 0
  const maxDate = todayInputValue()

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Business Management' }, { label: 'Payments & Expenses' }]}
        title="Payments & Expenses"
        description="Track paid order revenue, payment methods, transactions, and operating expenses."
        actions={
          <>
            <label htmlFor="payments-range" className="sr-only">
              Date range
            </label>
            <Select
              id="payments-range"
              value={range}
              onChange={(event) => changeRange(event.target.value)}
              className="w-auto min-w-36 bg-surface-container-lowest"
            >
              {PAYMENT_RANGE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            <Button icon="add" onClick={openAddModal}>
              Add Expense
            </Button>
          </>
        }
      />

      {summaryError ? (
        <Card className="flex items-center justify-between gap-4 border-error/40 bg-error-container/30 p-4">
          <p className="text-body-md text-on-error-container">{summaryError}</p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSummaryLoading(true)
              setSummaryError(null)
              setReloadKey((key) => key + 1)
            }}
          >
            Retry
          </Button>
        </Card>
      ) : null}

      <section
        aria-label="Financial summary"
        className="grid grid-cols-1 items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-4"
      >
        <SummaryCard
          label="Total Revenue"
          value={summaryLoading && !summary ? '—' : formatMoney(summary?.revenue ?? 0)}
          subtext={
            summary
              ? `${summary.counts.paid} paid · ${summary.counts.pending} pending`
              : undefined
          }
          icon="trending_up"
          iconClassName="bg-secondary-container text-on-secondary-container"
        />
        <SummaryCard
          label="Total Expenses"
          value={summaryLoading && !summary ? '—' : formatMoney(summary?.expenses ?? 0)}
          subtext={summary ? `${summary.counts.refunded} refunded orders` : undefined}
          icon="receipt"
          iconClassName="bg-error-container text-on-error-container"
        />
        <SummaryCard
          label="Net Profit"
          value={summaryLoading && !summary ? '—' : formatSignedMoney(summary?.net ?? 0)}
          subtext="Paid revenue minus expenses"
          icon="account_balance_wallet"
          iconClassName={
            (summary?.net ?? 0) < 0
              ? 'bg-error-container text-on-error-container'
              : 'bg-primary-container text-on-primary-container'
          }
          valueClassName={(summary?.net ?? 0) < 0 ? 'text-error' : undefined}
        />
        <Card className="flex flex-col justify-between gap-2 p-5">
          <p className="text-body-sm text-on-surface-variant">Payment Method Breakdown</p>
          {hasPaidRevenue ? (
            <>
              <ul className="flex items-center justify-between gap-2 font-label text-label-md text-on-surface tabular-nums">
                {methods.map((entry) => (
                  <li key={entry.method}>
                    {PAYMENT_METHOD_LABELS[entry.method] ?? entry.method} {entry.share}%
                  </li>
                ))}
              </ul>
              <div
                aria-hidden="true"
                className="flex h-2 w-full overflow-hidden rounded-full bg-surface-container"
              >
                {methods.map((entry) => (
                  <span
                    key={entry.method}
                    className={PAYMENT_METHOD_BAR_CLASSES[entry.method] ?? 'bg-muted'}
                    style={{ width: `${entry.share}%` }}
                  />
                ))}
              </div>
              <p className="sr-only">
                {methods
                  .map((entry) => `${PAYMENT_METHOD_LABELS[entry.method] ?? entry.method} ${entry.share}%`)
                  .join(', ')}
                .
              </p>
            </>
          ) : (
            <p className="text-body-sm text-on-surface-variant">
              {summaryLoading ? 'Loading breakdown…' : 'No paid orders in this range yet.'}
            </p>
          )}
        </Card>
      </section>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <TableCard
          className="lg:col-span-7"
          toolbar={
            <div className="flex w-full flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-title-lg text-on-surface">Payment Transactions</h2>
                <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                  {txPagination.total} total
                </span>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <SearchField
                  id="transactions-search"
                  label="Search transactions"
                  placeholder="Order #, transaction ID, or customer…"
                  value={txQuery}
                  onChange={(event) => setTxQuery(event.target.value)}
                  className="sm:flex-1"
                />
                <div className="flex gap-2">
                  <Select
                    aria-label="Filter by payment method"
                    value={txMethod}
                    onChange={(event) => {
                      setTxError(null)
                      setTxLoading(true)
                      setTxMethod(event.target.value)
                      setTxPage(1)
                    }}
                    className="w-auto min-w-28"
                  >
                    <option value="">All methods</option>
                    {Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                  <Select
                    aria-label="Filter by payment status"
                    value={txStatus}
                    onChange={(event) => {
                      setTxError(null)
                      setTxLoading(true)
                      setTxStatus(event.target.value)
                      setTxPage(1)
                    }}
                    className="w-auto min-w-28"
                  >
                    <option value="">All statuses</option>
                    {Object.entries(PAYMENT_STATUS_LABELS).map(([value, label]) => (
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
            txPagination.totalPages > 1 ? (
              <Pagination
                page={txPagination.page}
                pageCount={txPagination.totalPages}
                onChange={(nextPage) => {
                  setTxError(null)
                  setTxLoading(true)
                  setTxPage(nextPage)
                }}
              />
            ) : null
          }
        >
          {txError ? (
            <div className="p-5">
              <EmptyState
                icon="error_outline"
                title="Could not load transactions"
                description={txError}
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setTxError(null)
                      setTxLoading(true)
                      setReloadKey((key) => key + 1)
                    }}
                  >
                    Retry
                  </Button>
                }
              />
            </div>
          ) : txLoading ? (
            <p className="p-6 text-center text-body-md text-on-surface-variant">
              Loading transactions…
            </p>
          ) : transactions.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon="payments"
                title="No transactions found"
                description="No orders match the selected date range and filters."
              />
            </div>
          ) : (
            <Table>
              <THead>
                <tr>
                  <Th>Order</Th>
                  <Th className="md:max-xl:hidden">Transaction</Th>
                  <Th className="md:max-xl:hidden">Customer</Th>
                  <Th>Method</Th>
                  <Th className="text-right">Amount</Th>
                  <Th>Status</Th>
                  <Th className="md:max-xl:hidden">Date</Th>
                </tr>
              </THead>
              <TBody>
                {transactions.map((transaction) => (
                  <Tr key={transaction.id}>
                    <Td label="Order" className="font-mono text-mono-md whitespace-nowrap">
                      {transaction.orderNumber}
                    </Td>
                    <Td
                      label="Transaction"
                      className="font-mono text-mono-sm text-on-surface-variant whitespace-nowrap md:max-xl:hidden"
                    >
                      {transaction.transactionId || '—'}
                    </Td>
                    <Td label="Customer" className="text-on-surface md:max-xl:hidden">
                      {transaction.customerName}
                    </Td>
                    <Td label="Method" className="text-on-surface-variant">
                      {PAYMENT_METHOD_LABELS[transaction.method] ?? transaction.method}
                    </Td>
                    <Td label="Amount" className="text-right tabular-nums whitespace-nowrap">
                      {formatMoney(transaction.amount)}
                    </Td>
                    <Td label="Status">
                      <Badge tone={TRANSACTION_STATUS_TONES[transaction.status] ?? 'neutral'}>
                        {PAYMENT_STATUS_LABELS[transaction.status] ?? transaction.status}
                      </Badge>
                    </Td>
                    <Td
                      label="Date"
                      className="text-body-sm text-on-surface-variant whitespace-nowrap md:max-xl:hidden"
                    >
                      {formatShortDate(transaction.paidAt || transaction.createdAt)}
                    </Td>
                  </Tr>
                ))}
              </TBody>
            </Table>
          )}
        </TableCard>

        <Card className="flex flex-col gap-4 p-4 lg:col-span-5 sm:p-5">
          <CardHeader
            title="Expense Records"
            action={
              <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                {expPagination.total} total
              </span>
            }
          />

          <SearchField
            id="expenses-search"
            label="Search expenses"
            placeholder="Search title or note…"
            value={expQuery}
            onChange={(event) => setExpQuery(event.target.value)}
          />

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter expenses by category">
            {[
              { value: '', label: 'All' },
              ...EXPENSE_CATEGORY_OPTIONS,
            ].map((option) => {
              const active = expCategory === option.value
              return (
                <button
                  key={option.value || 'all'}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    if (expCategory === option.value) return
                    setExpError(null)
                    setExpLoading(true)
                    setExpCategory(option.value)
                    setExpPage(1)
                  }}
                  className={cn(
                    'rounded-full border px-3 py-1 font-label text-label-md transition-colors motion-state',
                    active
                      ? 'border-primary bg-primary text-on-primary'
                      : 'border-outline bg-surface text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface',
                  )}
                >
                  {option.label}
                </button>
              )
            })}
          </div>

          {expError ? (
            <EmptyState
              icon="error_outline"
              title="Could not load expenses"
              description={expError}
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setExpError(null)
                    setExpLoading(true)
                    setReloadKey((key) => key + 1)
                  }}
                >
                  Retry
                </Button>
              }
            />
          ) : expLoading ? (
            <p className="py-6 text-center text-body-md text-on-surface-variant">
              Loading expenses…
            </p>
          ) : expenses.length === 0 ? (
            <EmptyState
              icon="receipt_long"
              title="No expenses recorded"
              description="Add an operating expense to track costs against paid revenue."
              action={
                <Button size="sm" icon="add" onClick={openAddModal}>
                  Add Expense
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-outline">
              {expenses.map((expense) => (
                <li key={expense.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-title-sm text-on-surface">{expense.title}</p>
                    <p className="text-body-sm text-on-surface-variant">
                      {EXPENSE_CATEGORY_LABELS[expense.category] ?? expense.category} ·{' '}
                      {formatShortDate(expense.date)}
                    </p>
                    {expense.note ? (
                      <p className="mt-1 line-clamp-2 text-body-sm text-on-surface-variant">
                        {expense.note}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <span className="mr-1 text-title-md text-error tabular-nums whitespace-nowrap">
                      -{formatMoney(expense.amount)}
                    </span>
                    <IconButton
                      icon="edit"
                      label={`Edit ${expense.title}`}
                      onClick={() => openEditModal(expense)}
                    />
                    <IconButton
                      icon="delete"
                      label={`Delete ${expense.title}`}
                      onClick={() => setDeleting(expense)}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}

          {expPagination.totalPages > 1 ? (
            <Pagination
              page={expPagination.page}
              pageCount={expPagination.totalPages}
              onChange={(nextPage) => {
                setExpError(null)
                setExpLoading(true)
                setExpPage(nextPage)
              }}
              className="border-t border-outline pt-3"
            />
          ) : null}
        </Card>
      </div>

      <Modal
        open={formOpen}
        onClose={closeFormModal}
        title={editing ? 'Edit Expense' : 'Add Expense'}
        description={
          editing
            ? 'Update the expense details. Totals recalculate automatically.'
            : 'Record an operating expense in your restaurant ledger.'
        }
        footer={
          <>
            <Button variant="ghost" onClick={closeFormModal} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" form="expense-form" disabled={submitting}>
              {submitting ? 'Saving…' : editing ? 'Save Changes' : 'Save Expense'}
            </Button>
          </>
        }
      >
        <form
          key={editing ? editing.id : 'new-expense'}
          id="expense-form"
          onSubmit={handleExpenseSubmit}
          className="flex flex-col gap-4"
        >
          {formError ? (
            <p
              role="alert"
              className="rounded-base border border-error/40 bg-error-container/30 px-3 py-2 text-body-sm text-on-error-container"
            >
              {formError}
            </p>
          ) : null}

          <Field id="expense-title" label="Expense title" required>
            {(props) => (
              <Input
                {...props}
                name="title"
                defaultValue={editing?.title ?? ''}
                placeholder="e.g. Fresh Produce Delivery"
                minLength={2}
                maxLength={100}
                required
              />
            )}
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field id="expense-category" label="Category" required>
              {(props) => (
                <Select
                  {...props}
                  name="category"
                  defaultValue={editing?.category ?? EXPENSE_CATEGORY_OPTIONS[0].value}
                >
                  {EXPENSE_CATEGORY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field id="expense-amount" label="Amount (৳)" required>
              {(props) => (
                <Input
                  {...props}
                  name="amount"
                  type="number"
                  min="0.01"
                  max="1000000"
                  step="0.01"
                  defaultValue={editing ? editing.amount.toFixed(2) : ''}
                  placeholder="0.00"
                  required
                />
              )}
            </Field>
          </div>

          <Field id="expense-date" label="Date" hint="Cannot be in the future" required>
            {(props) => (
              <Input
                {...props}
                name="date"
                type="date"
                max={maxDate}
                defaultValue={editing ? toDateInputValue(editing.date) : maxDate}
                required
              />
            )}
          </Field>

          <Field id="expense-note" label="Note">
            {(props) => (
              <Textarea
                {...props}
                name="note"
                rows={3}
                maxLength={300}
                defaultValue={editing?.note ?? ''}
                placeholder="Optional supplier or invoice details…"
              />
            )}
          </Field>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleting)}
        onClose={() => {
          if (!deletingBusy) setDeleting(null)
        }}
        title="Delete Expense"
        description={
          deleting
            ? `Remove "${deleting.title}" (${formatMoney(deleting.amount)}) from expense records? This cannot be undone.`
            : ''
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)} disabled={deletingBusy}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmDeleteExpense} disabled={deletingBusy}>
              {deletingBusy ? 'Deleting…' : 'Delete Expense'}
            </Button>
          </>
        }
      />

      <Toast message={message} onDismiss={dismiss} />
    </>
  )
}
