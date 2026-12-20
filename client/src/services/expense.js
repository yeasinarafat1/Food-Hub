import { apiRequest, buildQuery } from './api.js'
import { amountToPoisha, poishaToAmount } from '../lib/format.js'

function toUiExpense(expense) {
  return {
    ...expense,
    amount: poishaToAmount(expense.amount) ?? 0,
  }
}

function toPayload(input) {
  const payload = {}
  if (input.title !== undefined) payload.title = input.title
  if (input.category !== undefined) payload.category = input.category
  if (input.amount !== undefined) payload.amount = amountToPoisha(input.amount)
  if (input.date !== undefined && input.date !== '') payload.date = input.date
  if (input.note !== undefined) payload.note = input.note
  return payload
}

export const expenseService = {
  listExpenses: async (params, token) => {
    const data = await apiRequest(`/expenses${buildQuery(params)}`, { token })
    return {
      expenses: (data.expenses ?? []).map(toUiExpense),
      pagination: data.pagination,
    }
  },
  createExpense: async (input, token) => {
    const data = await apiRequest('/expenses', {
      method: 'POST',
      token,
      body: toPayload(input),
    })
    return { expense: toUiExpense(data.expense) }
  },
  updateExpense: async (id, input, token) => {
    const data = await apiRequest(`/expenses/${id}`, {
      method: 'PATCH',
      token,
      body: toPayload(input),
    })
    return { expense: toUiExpense(data.expense) }
  },
  deleteExpense: async (id, token) => {
    return apiRequest(`/expenses/${id}`, {
      method: 'DELETE',
      token,
    })
  },
}
