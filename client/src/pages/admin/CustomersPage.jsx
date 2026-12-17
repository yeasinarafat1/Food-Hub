import { useEffect, useState } from 'react'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Drawer } from '../../components/ui/Drawer.jsx'
import { PageHeader, SearchField } from '../../components/ui/PageHeader.jsx'
import { EmptyState } from '../../components/ui/StatCard.jsx'
import { Table, TableCard, TBody, Td, Th, THead, Tr } from '../../components/ui/Table.jsx'
import { Avatar, Pagination } from '../../components/ui/Tabs.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { formatMoney, formatShortDate } from '../../lib/format.js'
import { ORDER_STATUS_META, formatOrderDateTime } from '../../lib/order.js'
import { customerService } from '../../services/customer.js'

const PAGE_SIZE = 10

export function CustomersPage() {
  const { accessToken } = useAuth()

  const [customers, setCustomers] = useState([])
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 })
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [selectedId, setSelectedId] = useState(null)
  const [profile, setProfile] = useState(null)
  const [profileOrders, setProfileOrders] = useState([])
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileError, setProfileError] = useState(null)
  const [profileReloadKey, setProfileReloadKey] = useState(0)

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

    customerService
      .listCustomers(
        {
          page,
          limit: PAGE_SIZE,
          search: search || undefined,
        },
        accessToken,
      )
      .then((data) => {
        if (cancelled) return
        setCustomers(data.customers)
        setPagination(data.pagination)
      })
      .catch((loadError) => {
        if (cancelled) return
        setError(loadError.message ?? 'Could not load customers.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [accessToken, page, search, reloadKey])

  useEffect(() => {
    if (!accessToken || !selectedId) return undefined
    let cancelled = false

    customerService
      .getCustomer(selectedId, accessToken)
      .then((data) => {
        if (cancelled) return
        setProfile(data.customer)
        setProfileOrders(data.orders)
      })
      .catch((loadError) => {
        if (cancelled) return
        setProfileError(loadError.message ?? 'Could not load the customer profile.')
      })
      .finally(() => {
        if (!cancelled) setProfileLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [accessToken, selectedId, profileReloadKey])

  function openProfile(id) {
    if (id === selectedId) return
    setSelectedId(id)
    setProfile(null)
    setProfileOrders([])
    setProfileError(null)
    setProfileLoading(true)
  }

  function closeProfile() {
    setSelectedId(null)
    setProfile(null)
    setProfileOrders([])
    setProfileError(null)
    setProfileLoading(false)
  }

  function retryProfile() {
    setProfileError(null)
    setProfileLoading(true)
    setProfileReloadKey((key) => key + 1)
  }

  function changeSearch(value) {
    setQuery(value)
  }

  function clearSearch() {
    setError(null)
    setLoading(true)
    setQuery('')
    setSearch('')
    setPage(1)
  }

  function changePage(nextPage) {
    if (nextPage === page) return
    setError(null)
    setLoading(true)
    setPage(nextPage)
  }

  function retry() {
    setError(null)
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  const hasSearch = query.trim() !== ''

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Business Management' }, { label: 'Customers' }]}
        title="Customers"
        description="View customer profiles, spending totals, and recent order histories."
      />

      <TableCard
        toolbar={
          <>
            <SearchField
              id="customer-search"
              label="Search customers"
              placeholder="Search by name, email, or phone…"
              value={query}
              onChange={(event) => changeSearch(event.target.value)}
              className="sm:max-w-72"
            />
            <p className="text-body-sm text-on-surface-variant tabular-nums">
              Showing {customers.length} of {pagination.total} customers
            </p>
          </>
        }
        footer={
          pagination.totalPages > 1 ? (
            <Pagination page={pagination.page} pageCount={pagination.totalPages} onChange={changePage} />
          ) : null
        }
      >
        {loading ? (
          <p role="status" className="p-6 text-center text-body-md text-on-surface-variant">
            Loading customers…
          </p>
        ) : error ? (
          <div className="p-4 sm:p-5">
            <EmptyState
              icon="cloud_off"
              title="Could not load customers"
              description={error}
              action={
                <Button variant="outline" size="sm" onClick={retry}>
                  Try again
                </Button>
              }
            />
          </div>
        ) : customers.length === 0 ? (
          <div className="p-4 sm:p-5">
            <EmptyState
              icon="person_search"
              title={hasSearch ? 'No customers match' : 'No customers yet'}
              description={
                hasSearch
                  ? 'Try a different name, email address, or phone number.'
                  : 'Customers who create an account will appear here.'
              }
              action={
                hasSearch ? (
                  <Button variant="outline" size="sm" onClick={clearSearch}>
                    Clear search
                  </Button>
                ) : null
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
              {customers.map((customer) => (
                <Tr key={customer.id} onClick={() => openProfile(customer.id)}>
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
                    {customer.totalOrders}
                  </Td>
                  <Td label="Total Spending" className="text-right tabular-nums">
                    {formatMoney(customer.totalSpent)}
                  </Td>
                  <Td
                    label="Registered"
                    className="md:max-xl:hidden text-body-sm text-on-surface-variant whitespace-nowrap"
                  >
                    {formatShortDate(customer.createdAt)}
                  </Td>
                  <Td label="Actions" className="text-right">
                    <Button variant="outline" size="sm" onClick={() => openProfile(customer.id)}>
                      View Profile
                    </Button>
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        )}
      </TableCard>

      <Drawer open={Boolean(selectedId)} onClose={closeProfile} title="Customer Profile">
        {profileLoading ? (
          <p role="status" className="text-body-md text-on-surface-variant">
            Loading customer profile…
          </p>
        ) : profileError ? (
          <EmptyState
            icon="cloud_off"
            title="Could not load the profile"
            description={profileError}
            action={
              <Button variant="outline" size="sm" onClick={retryProfile}>
                Try again
              </Button>
            }
          />
        ) : profile ? (
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <Avatar name={profile.name} size="lg" />
              <div>
                <h3 className="flex flex-wrap items-center gap-2 text-title-lg text-on-surface">
                  {profile.name}
                  {!profile.isActive ? <Badge tone="error">Inactive</Badge> : null}
                </h3>
                <p className="text-body-sm text-on-surface-variant">
                  Customer since {formatShortDate(profile.createdAt)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-md border border-outline bg-surface p-4">
                <p className="text-body-sm text-on-surface-variant">Total Orders</p>
                <p className="text-headline-md text-on-surface tabular-nums">{profile.totalOrders}</p>
              </div>
              <div className="rounded-md border border-outline bg-surface p-4">
                <p className="text-body-sm text-on-surface-variant">Total Spending</p>
                <p className="text-headline-md text-primary tabular-nums">
                  {formatMoney(profile.totalSpent)}
                </p>
              </div>
            </div>

            <section aria-label="Contact information" className="flex flex-col gap-2 rounded-md border border-outline bg-surface p-4">
              <h3 className="font-label text-label-sm tracking-wider text-on-surface-variant uppercase">
                Contact Information
              </h3>
              <p className="text-body-md break-all text-on-surface">{profile.email}</p>
              <p className="text-body-md text-on-surface-variant tabular-nums">{profile.phone}</p>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="font-label text-label-sm tracking-wider text-on-surface-variant uppercase">
                Recent Order History
              </h3>
              {profileOrders.length === 0 ? (
                <p className="rounded-md border border-outline bg-surface p-4 text-body-md text-on-surface-variant">
                  No orders yet.
                </p>
              ) : (
                <ul className="divide-y divide-outline rounded-md border border-outline bg-surface-container-lowest">
                  {profileOrders.map((order) => {
                    const meta = ORDER_STATUS_META[order.status] ?? {
                      label: order.status,
                      tone: 'neutral',
                    }
                    return (
                      <li key={order.id} className="flex items-center justify-between gap-3 p-3">
                        <span className="flex flex-col gap-0.5">
                          <span className="font-mono text-mono-md text-on-surface">
                            {order.orderNumber}
                          </span>
                          <span className="flex flex-wrap items-center gap-2 text-body-sm text-on-surface-variant">
                            {formatOrderDateTime(order.createdAt)}
                            <Badge tone={meta.tone}>{meta.label}</Badge>
                          </span>
                        </span>
                        <span className="text-title-sm whitespace-nowrap text-on-surface tabular-nums">
                          {formatMoney(order.total)}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          </div>
        ) : null}
      </Drawer>
    </>
  )
}
