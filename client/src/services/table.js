import { apiRequest, buildQuery } from './api.js'

export const tableService = {
  listTables: (params = {}, token) => apiRequest(`/tables${buildQuery(params)}`, { token }),
  createTable: async (payload, token) => {
    const data = await apiRequest('/tables', { method: 'POST', body: payload, token })
    return { table: data.table }
  },
  updateTableStatus: async (id, status, token) => {
    const data = await apiRequest(`/tables/${id}`, {
      method: 'PATCH',
      body: { status },
      token,
    })
    return { table: data.table }
  },
}
