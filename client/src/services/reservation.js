import { apiRequest, buildQuery } from './api.js'

export const reservationService = {
  checkAvailability: ({ startsAt, guests }) =>
    apiRequest(`/reservations/availability${buildQuery({ startsAt, guests })}`),
  createReservation: async (payload, token) => {
    const data = await apiRequest('/reservations', { method: 'POST', body: payload, token })
    return { reservation: data.reservation }
  },
  listMyReservations: async (token) => {
    const data = await apiRequest('/reservations/mine', { token })
    return data.reservations ?? []
  },
  listReservations: (params = {}, token) =>
    apiRequest(`/reservations${buildQuery(params)}`, { token }),
  updateReservationStatus: async (id, status, token) => {
    const data = await apiRequest(`/reservations/${id}/status`, {
      method: 'PATCH',
      body: { status },
      token,
    })
    return { reservation: data.reservation }
  },
}
