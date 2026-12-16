const API_BASE = '/api/v1'

export function buildQuery(params = {}) {
  const query = new URLSearchParams()

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value))
    }
  })

  const search = query.toString()
  return search ? `?${search}` : ''
}

export class ApiError extends Error {
  constructor(message, status = 0, errors = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

let authRefreshHandler = null

/** Registered by AuthProvider so a 401 can transparently refresh the access token once. */
export function setAuthRefreshHandler(handler) {
  authRefreshHandler = handler
}

async function performRequest(path, { method, body, token }, retried) {
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData
  const headers = {}

  if (body !== undefined && !isFormData) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      credentials: 'include',
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    })
  } catch {
    throw new ApiError('Unable to reach the server. Check your connection and try again.')
  }

  let payload = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (
    response.status === 401 &&
    !retried &&
    authRefreshHandler &&
    token &&
    !path.startsWith('/auth/')
  ) {
    let nextToken = null
    try {
      nextToken = await authRefreshHandler()
    } catch {
      nextToken = null
    }
    if (nextToken) {
      return performRequest(path, { method, body, token: nextToken }, true)
    }
  }

  if (!response.ok || payload?.success === false) {
    throw new ApiError(
      payload?.message ?? 'Something went wrong. Please try again.',
      response.status,
      payload?.errors ?? [],
    )
  }

  return payload?.data ?? payload
}

export async function apiRequest(path, { method = 'GET', body, token } = {}) {
  return performRequest(path, { method, body, token }, false)
}
