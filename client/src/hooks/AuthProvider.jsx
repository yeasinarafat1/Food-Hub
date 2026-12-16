import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { setAuthRefreshHandler } from '../services/api.js'
import { authService } from '../services/auth.js'
import { AuthContext } from './useAuth.js'

const ACCESS_REFRESH_INTERVAL_MS = 10 * 60 * 1000

let refreshPromise = null

// Dedupes the bootstrap refresh so React StrictMode's double effect does not
// rotate the refresh token twice with the same cookie.
function refreshOnce() {
  if (!refreshPromise) {
    refreshPromise = authService.refresh().finally(() => {
      refreshPromise = null
    })
  }
  return refreshPromise
}

/**
 * Holds the in-memory access token and the signed-in user. The refresh token
 * lives in an httpOnly cookie and restores the session on page reload.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [accessToken, setAccessToken] = useState(null)
  const [status, setStatus] = useState('loading')
  const lastRefreshAt = useRef(0)

  useEffect(() => {
    let cancelled = false

    refreshOnce()
      .then((data) => {
        if (cancelled) return
        lastRefreshAt.current = Date.now()
        setUser(data.user)
        setAccessToken(data.accessToken)
        setStatus('authenticated')
      })
      .catch(() => {
        if (cancelled) return
        setUser(null)
        setAccessToken(null)
        setStatus('guest')
      })

    return () => {
      cancelled = true
    }
  }, [])

  const refreshAccessToken = useCallback(async () => {
    const data = await refreshOnce()
    lastRefreshAt.current = Date.now()
    setUser(data.user)
    setAccessToken(data.accessToken)
    setStatus('authenticated')
    return data.accessToken
  }, [])

  useEffect(() => {
    setAuthRefreshHandler(refreshAccessToken)
    return () => setAuthRefreshHandler(null)
  }, [refreshAccessToken])

  useEffect(() => {
    if (status !== 'authenticated') return undefined

    const timer = setInterval(() => {
      refreshAccessToken().catch(() => {})
    }, ACCESS_REFRESH_INTERVAL_MS)

    function handleVisibility() {
      if (document.visibilityState !== 'visible') return
      if (Date.now() - lastRefreshAt.current < ACCESS_REFRESH_INTERVAL_MS) return
      refreshAccessToken().catch(() => {})
    }

    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [status, refreshAccessToken])

  const applySession = useCallback((data) => {
    lastRefreshAt.current = Date.now()
    setUser(data.user)
    setAccessToken(data.accessToken)
    setStatus('authenticated')
    return data.user
  }, [])

  const login = useCallback(
    async (credentials) => applySession(await authService.login(credentials)),
    [applySession],
  )

  const register = useCallback(
    async (payload) => applySession(await authService.register(payload)),
    [applySession],
  )

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } catch {
      // Clear the local session even if the server is unreachable.
    } finally {
      setUser(null)
      setAccessToken(null)
      setStatus('guest')
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      accessToken,
      status,
      isAuthenticated: status === 'authenticated',
      login,
      register,
      logout,
    }),
    [user, accessToken, status, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
