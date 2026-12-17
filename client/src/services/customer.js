import { apiRequest, buildQuery } from './api.js'
import { poishaToAmount } from '../lib/format.js'

function toUiCustomer(customer) {
  return {
    ...customer,
    totalSpent: poishaToAmount(customer.totalSpent) ?? 0,
  }
}

export const customerService = {
  listCustomers: async (params, token) => {
    const data = await apiRequest(`/customers${buildQuery(params)}`, { token })
    return {
      customers: (data.customers ?? []).map(toUiCustomer),
      pagination: data.pagination,
    }
  },
  getCustomer: async (id, token) => {
    const data = await apiRequest(`/customers/${id}`, { token })
    return {
      customer: toUiCustomer(data.customer),
      orders: (data.orders ?? []).map((order) => ({
        ...order,
        total: poishaToAmount(order.total) ?? 0,
      })),
    }
  },
}
