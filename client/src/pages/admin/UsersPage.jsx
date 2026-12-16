import { useEffect, useState } from 'react'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Select } from '../../components/ui/Form.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { PageHeader, SearchField } from '../../components/ui/PageHeader.jsx'
import { EmptyState } from '../../components/ui/StatCard.jsx'
import { Table, TableCard, TBody, Td, Th, THead, Tr } from '../../components/ui/Table.jsx'
import { Avatar, Pagination } from '../../components/ui/Tabs.jsx'
import { FilterChips } from '../../components/ui/FilterChips.jsx'
import { Toast } from '../../components/ui/Toast.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useToast } from '../../hooks/useToast.js'
import { ROLE_LABELS } from '../../lib/roles.js'
import { userService } from '../../services/user.js'

const PAGE_SIZE = 10
const ROLE_OPTIONS = ['customer', 'staff', 'manager', 'admin']
const ROLE_TONES = {
  admin: 'primary',
  manager: 'info',
  staff: 'secondary',
  customer: 'neutral',
}
const ROLE_FILTERS = [
  { value: 'all', label: 'All' },
  ...ROLE_OPTIONS.map((role) => ({ value: role, label: ROLE_LABELS[role] })),
]

export function UsersPage() {
  const { accessToken, user: currentUser } = useAuth()
  const { message, show, dismiss } = useToast()
  const [users, setUsers] = useState([])
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 })
  const [roleFilter, setRoleFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [busyId, setBusyId] = useState(null)
  const [deactivating, setDeactivating] = useState(null)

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

    userService
      .listUsers(
        {
          page,
          limit: PAGE_SIZE,
          role: roleFilter === 'all' ? undefined : roleFilter,
          search: search || undefined,
        },
        accessToken,
      )
      .then((data) => {
        if (cancelled) return
        setUsers(data.users)
        setPagination(data.pagination)
      })
      .catch((loadError) => {
        if (cancelled) return
        setError(loadError.message ?? 'Could not load users.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [accessToken, page, roleFilter, search, reloadKey])

  const hasFilters = roleFilter !== 'all' || query.trim() !== ''

  function clearFilters() {
    setError(null)
    setLoading(true)
    setRoleFilter('all')
    setQuery('')
    setSearch('')
    setPage(1)
  }

  function changeRoleFilter(value) {
    if (value === roleFilter) return
    setError(null)
    setLoading(true)
    setRoleFilter(value)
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

  async function changeRole(target, role) {
    if (role === target.role || busyId) return
    setBusyId(target.id)

    try {
      const data = await userService.updateUser(target.id, { role }, accessToken)
      setUsers((current) => current.map((item) => (item.id === target.id ? data.user : item)))
      show(`${data.user.first_name} ${data.user.last_name} is now ${ROLE_LABELS[data.user.role]}`)
    } catch (actionError) {
      show(actionError.message ?? 'Could not update the role.')
    } finally {
      setBusyId(null)
    }
  }

  async function updateStatus(target, isActive) {
    if (busyId) return
    setBusyId(target.id)

    try {
      const data = await userService.updateUser(target.id, { isActive }, accessToken)
      setUsers((current) => current.map((item) => (item.id === target.id ? data.user : item)))
      show(
        `${data.user.first_name} ${data.user.last_name} is now ${isActive ? 'active' : 'inactive'}`,
      )
    } catch (actionError) {
      show(actionError.message ?? 'Could not update the account status.')
    } finally {
      setBusyId(null)
    }
  }

  function confirmDeactivate() {
    const target = deactivating
    setDeactivating(null)
    if (target) updateStatus(target, false)
  }

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'System' }, { label: 'User Management' }]}
        title="User Management"
        description="Review accounts and manage what each person can access."
      />

      <FilterChips
        label="Role filters"
        items={ROLE_FILTERS}
        value={roleFilter}
        onChange={changeRoleFilter}
      />

      <TableCard
        toolbar={
          <>
            <SearchField
              id="users-search"
              label="Search users"
              placeholder="Search by name or email…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="sm:max-w-72"
            />
            <p className="text-body-sm text-on-surface-variant tabular-nums">
              Showing {users.length} of {pagination.total} users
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
            Loading users…
          </p>
        ) : error ? (
          <div className="p-4 sm:p-5">
            <EmptyState
              icon="cloud_off"
              title="Could not load users"
              description={error}
              action={
                <Button variant="outline" size="sm" onClick={retry}>
                  Try again
                </Button>
              }
            />
          </div>
        ) : users.length === 0 ? (
          <div className="p-4 sm:p-5">
            <EmptyState
              icon="person_search"
              title="No users found"
              description="Try a different name, email, role, or search term."
              action={
                hasFilters ? (
                  <Button variant="outline" size="sm" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : null
              }
            />
          </div>
        ) : (
          <Table>
            <THead>
              <tr>
                <Th>User</Th>
                <Th>Email</Th>
                <Th className="md:max-xl:hidden">Phone</Th>
                <Th>Role</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </THead>
            <TBody>
              {users.map((account) => {
                const isSelf = currentUser?.id === account.id
                const busy = busyId === account.id

                return (
                  <Tr key={account.id}>
                    <Td label="User">
                      <span className="flex items-center gap-3">
                        <Avatar
                          name={`${account.first_name} ${account.last_name}`}
                          size="sm"
                        />
                        <span className="flex items-center gap-2">
                          <span className="whitespace-nowrap text-title-sm text-on-surface">
                            {account.first_name} {account.last_name}
                          </span>
                          {isSelf ? <Badge tone="neutral">You</Badge> : null}
                        </span>
                      </span>
                    </Td>
                    <Td label="Email" className="break-all text-on-surface-variant md:max-w-56 md:truncate">
                      {account.email}
                    </Td>
                    <Td
                      label="Phone"
                      className="md:max-xl:hidden whitespace-nowrap text-on-surface-variant tabular-nums"
                    >
                      {account.phone_number}
                    </Td>
                    <Td label="Role">
                      <span className="flex items-center gap-2">
                        <span className="w-36 max-w-full">
                          <Select
                            aria-label={`Role for ${account.first_name} ${account.last_name}`}
                            value={account.role}
                            disabled={isSelf || busy}
                            title={
                              isSelf
                                ? 'You cannot change your own role'
                                : `Change role for ${account.first_name} ${account.last_name}`
                            }
                            onChange={(event) => changeRole(account, event.target.value)}
                          >
                            {ROLE_OPTIONS.map((role) => (
                              <option key={role} value={role}>
                                {ROLE_LABELS[role]}
                              </option>
                            ))}
                          </Select>
                        </span>
                        <Badge tone={ROLE_TONES[account.role]} className="hidden md:inline-flex">
                          {ROLE_LABELS[account.role]}
                        </Badge>
                      </span>
                    </Td>
                    <Td label="Status">
                      <Badge tone={account.isActive ? 'success' : 'error'} dot>
                        {account.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </Td>
                    <Td label="Actions" className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isSelf || busy}
                        title={
                          isSelf
                            ? 'You cannot change your own account status'
                            : undefined
                        }
                        onClick={() =>
                          account.isActive
                            ? setDeactivating(account)
                            : updateStatus(account, true)
                        }
                      >
                        {account.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                    </Td>
                  </Tr>
                )
              })}
            </TBody>
          </Table>
        )}
      </TableCard>

      <Modal
        open={Boolean(deactivating)}
        onClose={() => setDeactivating(null)}
        title="Deactivate user?"
        description={
          deactivating
            ? `${deactivating.first_name} ${deactivating.last_name} will be signed out and blocked from signing in until reactivated.`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeactivating(null)}>
              Cancel
            </Button>
            <Button variant="danger" icon="block" onClick={confirmDeactivate}>
              Deactivate
            </Button>
          </>
        }
      />

      <Toast message={message} onDismiss={dismiss} />
    </>
  )
}
