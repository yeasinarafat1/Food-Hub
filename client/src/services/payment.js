import { apiRequest, buildQuery } from './api.js'
import { poishaToAmount } from '../lib/format.js'

function toUiTransaction(transaction) {
  return {
    ...transaction,
    amount: poishaToAmount(transaction.amount) ?? 0,
  }
}

export const paymentService = {
  getSummary: async (params, token) => {
    const data = await apiRequest(`/payments/summary${buildQuery(params)}`, { token })
    return {
      ...data,
      revenue: poishaToAmount(data.revenue) ?? 0,
      expenses: poishaToAmount(data.expenses) ?? 0,
      net: poishaToAmount(data.net) ?? 0,
      methods: (data.methods ?? []).map((entry) => ({
        ...entry,
        amount: poishaToAmount(entry.amount) ?? 0,
      })),
    }
  },
  listTransactions: async (params, token) => {
    const data = await apiRequest(`/payments/transactions${buildQuery(params)}`, { token })
    return {
      transactions: (data.transactions ?? []).map(toUiTransaction),
      pagination: data.pagination,
    }
  },
}
