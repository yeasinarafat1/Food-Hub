import { apiRequest, buildQuery } from './api.js'

export const stockService = {
  listAlerts: async (token) => {
    return apiRequest('/stocks/alerts', { token })
  },
  listStocks: async (params, token) => {
    return apiRequest(`/stocks${buildQuery(params)}`, { token })
  },
  createStock: async (payload, token) => {
    return apiRequest('/stocks', {
      method: 'POST',
      token,
      body: payload,
    })
  },
  updateStock: async (id, payload, token) => {
    return apiRequest(`/stocks/${id}`, {
      method: 'PATCH',
      token,
      body: payload,
    })
  },
  adjustStock: async (id, payload, token) => {
    return apiRequest(`/stocks/${id}/adjust`, {
      method: 'PATCH',
      token,
      body: payload,
    })
  },
  deleteStock: async (id, token) => {
    return apiRequest(`/stocks/${id}`, {
      method: 'DELETE',
      token,
    })
  },
}
