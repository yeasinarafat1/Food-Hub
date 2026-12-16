import { apiRequest, buildQuery } from './api.js'

export const userService = {
  listUsers: (params, token) => apiRequest(`/users${buildQuery(params)}`, { token }),
  updateUser: (id, payload, token) =>
    apiRequest(`/users/${id}`, { method: 'PATCH', body: payload, token }),
}
