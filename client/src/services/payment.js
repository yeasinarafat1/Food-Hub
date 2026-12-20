import { apiRequest, buildQuery } from './api.js'
import { poishaToAmount } from '../lib/format.js'

function toUiTransaction(transaction) {
  return {
    ...transaction,
    amount: poishaToAmount(transaction.amount) ?? 0,
  }
}

function toUiPaymentRecord(record) {
  return {
    ...record,
    amount: poishaToAmount(record.amount) ?? 0,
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
  listRecords: async (params, token) => {
    const data = await apiRequest(`/payments/records${buildQuery(params)}`, { token })
    return {
      records: (data.records ?? []).map(toUiPaymentRecord),
      summary: {
        ...(data.summary ?? {}),
        paidAmount: poishaToAmount(data.summary?.paidAmount) ?? 0,
      },
      pagination: data.pagination,
    }
  },
  listMyPayments: async (params, token) => {
    const data = await apiRequest(`/payments/mine${buildQuery(params)}`, { token })
    return {
      payments: (data.payments ?? []).map(toUiPaymentRecord),
      summary: {
        count: data.summary?.count ?? 0,
        totalPaid: poishaToAmount(data.summary?.totalPaid) ?? 0,
      },
      pagination: data.pagination,
    }
  },
}
