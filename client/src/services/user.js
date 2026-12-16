import { apiRequest } from './api.js'

function buildQuery(params) {
  const query = new URLSearchParams()

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value))
    }
  })

  const search = query.toString()
  return search ? `?${search}` : ''
}

export const userService = {
  listUsers: (params, token) => apiRequest(`/users${buildQuery(params)}`, { token }),
  updateUser: (id, payload, token) =>
    apiRequest(`/users/${id}`, { method: 'PATCH', body: payload, token }),
}
