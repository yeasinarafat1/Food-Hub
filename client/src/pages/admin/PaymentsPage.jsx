import { useState } from 'react'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Card, CardHeader } from '../../components/ui/Card.jsx'
import { Field, Input, Select } from '../../components/ui/Form.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { PageHeader } from '../../components/ui/PageHeader.jsx'
import { Table, TableCard, TBody, Td, Th, THead, Tr } from '../../components/ui/Table.jsx'
import { Toast } from '../../components/ui/Toast.jsx'
import { useToast } from '../../hooks/useToast.js'
import { formatMoney } from '../../lib/format.js'
import {
  EXPENSES,
  EXPENSE_CATEGORIES,
  PAYMENT_SUMMARY,
  TRANSACTIONS,
  TRANSACTION_STATUS_TONES,
} from '../../data/payments.js'

function SummaryCard({ label, value, icon, iconClassName }) {
  return (
    <Card className="flex items-center justify-between gap-4 p-5">
      <div>
        <p className="text-body-sm text-on-surface-variant">{label}</p>
        <p className="mt-1 text-headline-md text-on-surface tabular-nums">{value}</p>
      </div>
      <span className={`flex size-11 shrink-0 items-center justify-center rounded-base ${iconClassName}`}>
        <Icon name={icon} size={22} />
      </span>
    </Card>
  )
}

export function PaymentsPage() {
  const [expenses, setExpenses] = useState(EXPENSES)
  const [formOpen, setFormOpen] = useState(false)
  const { message, show, dismiss } = useToast()

  function addExpense(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const title = String(data.get('title') ?? '').trim()
    if (!title) return

    setExpenses((current) => [
      {
        id: Date.now(),
        title,
        category: String(data.get('category') ?? EXPENSE_CATEGORIES[0]),
        date: 'Today',
        amount: Number(data.get('amount')) || 0,
      },
      ...current,
    ])
    show(`${title} added to the demo expenses`)
    setFormOpen(false)
  }

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Business Management' }, { label: 'Payments & Expenses' }]}
        title="Payments & Expenses"
        description="Track payment methods, settled transactions, and restaurant operating expenses."
        actions={
          <Button icon="add" onClick={() => setFormOpen(true)}>
            Add Expense
          </Button>
        }
      />

      <section aria-label="Financial summary" className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-3">
        <SummaryCard
          label="Total Revenue"
          value={formatMoney(PAYMENT_SUMMARY.revenue)}
          icon="trending_up"
          iconClassName="bg-secondary-container text-on-secondary-container"
        />
        <SummaryCard
          label="Total Expenses"
          value={formatMoney(PAYMENT_SUMMARY.expenses)}
          icon="receipt"
          iconClassName="bg-error-container text-on-error-container"
        />
        <Card className="flex flex-col justify-between gap-2 p-5">
          <p className="text-body-sm text-on-surface-variant">Payment Method Breakdown</p>
          <ul className="flex items-center justify-between gap-2 font-label text-label-md text-on-surface tabular-nums">
            {PAYMENT_SUMMARY.methods.map((method) => (
              <li key={method.label}>
                {method.label} {method.share}%
              </li>
            ))}
          </ul>
          <div aria-hidden="true" className="flex h-2 w-full overflow-hidden rounded-full bg-surface-container">
            {PAYMENT_SUMMARY.methods.map((method) => (
              <span key={method.label} className={method.barClassName} style={{ width: `${method.share}%` }} />
            ))}
          </div>
          <p className="sr-only">
            Card {PAYMENT_SUMMARY.methods[0].share}%, Online {PAYMENT_SUMMARY.methods[1].share}%, Cash{' '}
            {PAYMENT_SUMMARY.methods[2].share}%.
          </p>
        </Card>
      </section>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <TableCard className="lg:col-span-7" title="Payment Transactions">
          <Table>
            <THead>
              <tr>
                <Th>Transaction</Th>
                <Th>Method</Th>
                <Th className="text-right">Amount</Th>
                <Th>Status</Th>
              </tr>
            </THead>
            <TBody>
              {TRANSACTIONS.map((transaction) => (
                <Tr key={transaction.id}>
                  <Td label="Transaction" className="font-mono text-mono-md whitespace-nowrap">
                    {transaction.id}
                  </Td>
                  <Td label="Method" className="text-on-surface-variant">
                    {transaction.method}
                  </Td>
                  <Td label="Amount" className="text-right tabular-nums">
                    {formatMoney(transaction.amount)}
                  </Td>
                  <Td label="Status">
                    <Badge tone={TRANSACTION_STATUS_TONES[transaction.status]}>
                      {transaction.status}
                    </Badge>
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        </TableCard>

        <Card className="flex flex-col gap-4 p-4 lg:col-span-5 sm:p-5">
          <CardHeader
            title="Expense Records"
            action={<span className="text-label-md text-on-surface-variant">Demo data</span>}
          />
          <ul className="divide-y divide-outline">
            {expenses.map((expense) => (
              <li key={expense.id} className="flex items-center justify-between gap-3 py-3">
                <span className="flex flex-col gap-0.5">
                  <span className="text-title-sm text-on-surface">{expense.title}</span>
                  <span className="text-body-sm text-on-surface-variant">
                    {expense.category} · {expense.date}
                  </span>
                </span>
                <span className="text-title-md text-error tabular-nums whitespace-nowrap">
                  -{formatMoney(expense.amount)}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Add Expense"
        description="Demo form — nothing is saved to the server."
        footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="expense-form">
              Save Expense
            </Button>
          </>
        }
      >
        <form id="expense-form" onSubmit={addExpense} className="flex flex-col gap-4">
          <Field id="expense-title" label="Expense title" required>
            {(props) => (
              <Input {...props} name="title" placeholder="e.g. Fresh Produce Delivery" required />
            )}
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field id="expense-category" label="Category">
              {(props) => (
                <Select {...props} name="category" defaultValue={EXPENSE_CATEGORIES[0]}>
                  {EXPENSE_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field id="expense-amount" label="Amount ($)" required>
              {(props) => (
                <Input {...props} name="amount" type="number" min="0" step="0.01" required />
              )}
            </Field>
          </div>
        </form>
      </Modal>

      <Toast message={message} onDismiss={dismiss} />
    </>
  )
}
