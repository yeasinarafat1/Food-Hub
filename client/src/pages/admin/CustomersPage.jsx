import { useMemo, useState } from 'react'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Drawer } from '../../components/ui/Drawer.jsx'
import { PageHeader, SearchField } from '../../components/ui/PageHeader.jsx'
import { EmptyState } from '../../components/ui/StatCard.jsx'
import { Table, TableCard, TBody, Td, Th, THead, Tr } from '../../components/ui/Table.jsx'
import { Avatar } from '../../components/ui/Tabs.jsx'
import { formatMoney } from '../../lib/format.js'
import { CUSTOMERS } from '../../data/customers.js'
import { ORDER_STATUS_TONES } from '../../data/orders.js'

export function CustomersPage() {
  const [customers] = useState(CUSTOMERS)
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(null)

  const visibleCustomers = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return customers

    return customers.filter(
      (customer) =>
        customer.name.toLowerCase().includes(term) ||
        customer.email.toLowerCase().includes(term),
    )
  }, [customers, query])

  const selected = customers.find((customer) => customer.id === selectedId) ?? null

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Business Management' }, { label: 'Customers' }]}
        title="Customers"
        description="View guest profiles, spending totals, and complete order histories."
      />

      <TableCard
        toolbar={
          <>
            <SearchField
              id="customer-search"
              label="Search customers"
              placeholder="Search by name or email…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="sm:max-w-72"
            />
            <p className="text-body-sm text-on-surface-variant tabular-nums">
              Showing {visibleCustomers.length} of {customers.length} demo customers
            </p>
          </>
        }
      >
        {visibleCustomers.length === 0 ? (
          <div className="p-4 sm:p-5">
            <EmptyState
              icon="person_search"
              title="No customers match"
              description="Try a different name or email address."
              action={
                <Button variant="outline" size="sm" onClick={() => setQuery('')}>
                  Clear search
                </Button>
              }
            />
          </div>
        ) : (
          <Table>
            <THead>
              <tr>
                <Th>Customer</Th>
                <Th>Email</Th>
                <Th className="md:max-xl:hidden">Phone</Th>
                <Th className="text-right">Total Orders</Th>
                <Th className="text-right">Total Spending</Th>
                <Th className="md:max-xl:hidden">Registered</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </THead>
            <TBody>
              {visibleCustomers.map((customer) => (
                <Tr key={customer.id} onClick={() => setSelectedId(customer.id)}>
                  <Td label="Customer">
                    <span className="flex items-center gap-3">
                      <Avatar name={customer.name} size="sm" />
                      <span className="text-title-sm whitespace-nowrap text-on-surface">{customer.name}</span>
                    </span>
                  </Td>
                  <Td label="Email" className="break-all text-on-surface-variant md:max-w-56 md:truncate">
                    {customer.email}
                  </Td>
                  <Td
                    label="Phone"
                    className="md:max-xl:hidden text-on-surface-variant tabular-nums whitespace-nowrap"
                  >
                    {customer.phone}
                  </Td>
                  <Td label="Total Orders" className="text-right tabular-nums">
                    {customer.orders}
                  </Td>
                  <Td label="Total Spending" className="text-right tabular-nums">
                    {formatMoney(customer.spent)}
                  </Td>
                  <Td
                    label="Registered"
                    className="md:max-xl:hidden text-body-sm text-on-surface-variant whitespace-nowrap"
                  >
                    {customer.since}
                  </Td>
                  <Td label="Actions" className="text-right">
                    <Button variant="outline" size="sm" onClick={() => setSelectedId(customer.id)}>
                      View Profile
                    </Button>
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        )}
      </TableCard>

      <Drawer open={Boolean(selected)} onClose={() => setSelectedId(null)} title="Customer Profile">
        {selected ? (
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <Avatar name={selected.name} size="lg" />
              <div>
                <h3 className="text-title-lg text-on-surface">{selected.name}</h3>
                <p className="text-body-sm text-on-surface-variant">
                  Customer since {selected.since}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-md border border-outline bg-surface p-4">
                <p className="text-body-sm text-on-surface-variant">Total Orders</p>
                <p className="text-headline-md text-on-surface tabular-nums">{selected.orders}</p>
              </div>
              <div className="rounded-md border border-outline bg-surface p-4">
                <p className="text-body-sm text-on-surface-variant">Total Spending</p>
                <p className="text-headline-md text-primary tabular-nums">
                  {formatMoney(selected.spent)}
                </p>
              </div>
            </div>

            <section aria-label="Contact information" className="flex flex-col gap-2 rounded-md border border-outline bg-surface p-4">
              <h3 className="font-label text-label-sm tracking-wider text-on-surface-variant uppercase">
                Contact Information
              </h3>
              <p className="text-body-md text-on-surface">{selected.email}</p>
              <p className="text-body-md text-on-surface-variant tabular-nums">{selected.phone}</p>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="font-label text-label-sm tracking-wider text-on-surface-variant uppercase">
                Recent Order History
              </h3>
              <ul className="divide-y divide-outline rounded-md border border-outline bg-surface-container-lowest">
                {selected.history.map((order) => (
                  <li key={order.id} className="flex items-center justify-between gap-3 p-3">
                    <span className="flex flex-col gap-0.5">
                      <span className="font-mono text-mono-md text-on-surface">{order.id}</span>
                      <span className="flex items-center gap-2 text-body-sm text-on-surface-variant">
                        {order.date}
                        <Badge tone={ORDER_STATUS_TONES[order.status]}>{order.status}</Badge>
                      </span>
                    </span>
                    <span className="text-title-sm text-on-surface tabular-nums">
                      {formatMoney(order.total)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        ) : null}
      </Drawer>
    </>
  )
}
