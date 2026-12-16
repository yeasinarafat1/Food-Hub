import { apiRequest, buildQuery } from './api.js'

export const categoryService = {
  listCategories: (params = {}) => apiRequest(`/categories${buildQuery(params)}`),
  listManageCategories: (params, token) =>
    apiRequest(`/categories/manage${buildQuery(params)}`, { token }),
  createCategory: (payload, token) =>
    apiRequest('/categories', { method: 'POST', body: payload, token }),
  updateCategory: (id, payload, token) =>
    apiRequest(`/categories/${id}`, { method: 'PATCH', body: payload, token }),
  deleteCategory: (id, token) =>
    apiRequest(`/categories/${id}`, { method: 'DELETE', token }),
}
