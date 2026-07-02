import { createContext, useContext, useMemo, useState } from 'react'
import { clearAuth, getStoredUser, setAuth as persistAuth } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser())

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login: (token, profile) => {
        persistAuth(token, profile)
        setUser(profile)
      },
      logout: () => {
        clearAuth()
        setUser(null)
      },
    }),
    [user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
