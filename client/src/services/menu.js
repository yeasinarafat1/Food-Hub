import { apiRequest, buildQuery } from './api.js'
import { poishaToAmount } from '../lib/format.js'

/** API food items use poisha + category objects; the UI works in dollars. */
export function toUiFoodItem(item) {
  const hasDiscount =
    item.discountPrice !== null && item.discountPrice !== undefined && item.discountPrice > 0

  return {
    id: item.id,
    name: item.name,
    description: item.description,
    categoryId: item.category?.id ?? '',
    category: item.category?.name ?? '',
    icon: item.category?.icon ?? 'restaurant_menu',
    price: poishaToAmount(item.price) ?? 0,
    discount: hasDiscount ? poishaToAmount(item.discountPrice) : null,
    available: item.available,
    featured: item.featured,
    imageUrl: item.imageUrl ?? '',
  }
}

export const menuService = {
  listPublicFoodItems: async (params = {}) => {
    const data = await apiRequest(`/food-items${buildQuery(params)}`)
    return { ...data, items: data.items.map(toUiFoodItem) }
  },
  listManageFoodItems: async (params, token) => {
    const data = await apiRequest(`/food-items/manage${buildQuery(params)}`, { token })
    return { ...data, items: data.items.map(toUiFoodItem) }
  },
  createFoodItem: async (formData, token) => {
    const data = await apiRequest('/food-items', { method: 'POST', body: formData, token })
    return { item: toUiFoodItem(data.item) }
  },
  updateFoodItem: async (id, formData, token) => {
    const data = await apiRequest(`/food-items/${id}`, { method: 'PATCH', body: formData, token })
    return { item: toUiFoodItem(data.item) }
  },
  deleteFoodItem: (id, token) =>
    apiRequest(`/food-items/${id}`, { method: 'DELETE', token }),
}
