import { apiRequest, buildQuery } from './api.js'

export const ingredientService = {
  listIngredients: async (params, token) => {
    return apiRequest(`/ingredients${buildQuery(params)}`, { token })
  },
  createIngredient: async (payload, token) => {
    return apiRequest('/ingredients', {
      method: 'POST',
      token,
      body: payload,
    })
  },
  updateIngredient: async (id, payload, token) => {
    return apiRequest(`/ingredients/${id}`, {
      method: 'PATCH',
      token,
      body: payload,
    })
  },
  deleteIngredient: async (id, token) => {
    return apiRequest(`/ingredients/${id}`, {
      method: 'DELETE',
      token,
    })
  },
}
