import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

/** Session state shared by the auth screens, navbar and (later) route guards. */
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
