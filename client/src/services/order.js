import { apiRequest, buildQuery } from './api.js'
import { poishaToAmount } from '../lib/format.js'

function toUiItem(item) {
  return {
    ...item,
    unitPrice: poishaToAmount(item.unitPrice) ?? 0,
    lineTotal: poishaToAmount(item.lineTotal) ?? 0,
  }
}

function toUiTotals(data) {
  return {
    ...data,
    subtotal: poishaToAmount(data.subtotal) ?? 0,
    taxAmount: poishaToAmount(data.taxAmount) ?? 0,
    serviceCharge: poishaToAmount(data.serviceCharge) ?? 0,
    deliveryFee: poishaToAmount(data.deliveryFee) ?? 0,
    discountAmount: poishaToAmount(data.discountAmount) ?? 0,
    total: poishaToAmount(data.total) ?? 0,
  }
}

export function toUiOrder(order) {
  return {
    ...toUiTotals(order),
    items: (order.items ?? []).map(toUiItem),
  }
}

export const orderService = {
  quoteOrder: async (payload) => {
    const data = await apiRequest('/orders/quote', { method: 'POST', body: payload })
    return {
      ...toUiTotals(data),
      items: (data.items ?? []).map(toUiItem),
    }
  },
  createOrder: async (payload, token) => {
    const data = await apiRequest('/orders', { method: 'POST', body: payload, token })
    return { order: toUiOrder(data.order) }
  },
  initSslCommerzPayment: async (payload, token) => {
    const data = await apiRequest('/payments/sslcommerz/init', {
      method: 'POST',
      body: payload,
      token,
    })
    return {
      order: toUiOrder(data.order),
      payment: data.payment,
      gatewayUrl: data.gatewayUrl,
    }
  },
  listMyOrders: async (token) => {
    const data = await apiRequest('/orders/mine', { token })
    return (data.orders ?? []).map(toUiOrder)
  },
  getDashboardStats: async (range, token) => {
    const data = await apiRequest(`/orders/stats${buildQuery({ range })}`, { token })
    return {
      range: data.range,
      kpis: {
        revenue: poishaToAmount(data.kpis?.revenue) ?? 0,
        orders: data.kpis?.orders ?? 0,
        uncompleted: data.kpis?.uncompleted ?? 0,
        customers: data.kpis?.customers ?? 0,
      },
      revenueSeries: (data.revenueSeries ?? []).map((day) => ({
        date: day.date,
        revenue: poishaToAmount(day.revenue) ?? 0,
      })),
      statusBreakdown: data.statusBreakdown ?? [],
      popularDishes: data.popularDishes ?? [],
    }
  },
  listOrders: async (params, token) => {
    const data = await apiRequest(`/orders${buildQuery(params)}`, { token })
    return {
      orders: (data.orders ?? []).map(toUiOrder),
      pagination: data.pagination,
    }
  },
  updateOrderStatus: async (id, status, token) => {
    const data = await apiRequest(`/orders/${id}/status`, {
      method: 'PATCH',
      body: { status },
      token,
    })
    return { order: toUiOrder(data.order) }
  },
  markOrderPaid: async (id, token) => {
    const data = await apiRequest(`/orders/${id}/payment`, {
      method: 'PATCH',
      body: { status: 'paid' },
      token,
    })
    return { order: toUiOrder(data.order) }
  },
}
