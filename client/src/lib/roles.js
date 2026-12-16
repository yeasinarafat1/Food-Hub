export const STAFF_ROLES = ['admin', 'manager', 'staff']

export const ROLE_LABELS = {
  admin: 'Admin',
  manager: 'Manager',
  staff: 'Staff',
  customer: 'Customer',
}

export function isStaffRole(role) {
  return STAFF_ROLES.includes(role)
}

export function homeForRole(role) {
  return isStaffRole(role) ? '/admin/dashboard' : '/'
}

export function postLoginPath(role, from) {
  if (typeof from !== 'string' || !from.startsWith('/')) return homeForRole(role)

  const isAdminPath = from === '/admin' || from.startsWith('/admin/')
  if (isAdminPath && !isStaffRole(role)) return '/'

  return from
}

export function initialsFor(person) {
  if (!person) return 'FH'
  return `${person.first_name?.[0] ?? ''}${person.last_name?.[0] ?? ''}`.toUpperCase() || 'FH'
}
