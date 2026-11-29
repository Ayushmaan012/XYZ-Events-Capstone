import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import api from './api'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('xyz_user')
    return saved ? JSON.parse(saved) : null
  })
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('xyz_token')))

  useEffect(() => {
    if (!localStorage.getItem('xyz_token')) { setLoading(false); return }
    api.get('/auth/me').then(({ data }) => {
      const next = { ...data, roles: data.roles || data.Roles || [] }
      setUser(next); localStorage.setItem('xyz_user', JSON.stringify(next))
    }).catch(() => {
      localStorage.removeItem('xyz_token'); localStorage.removeItem('xyz_user'); setUser(null)
    }).finally(() => setLoading(false))
  }, [])

  const value = useMemo(() => ({
    user, loading,
    async login(email, password) {
      const { data } = await api.post('/auth/login', { email, password })
      const next = { email: data.email, fullName: data.fullName, roles: data.roles }
      localStorage.setItem('xyz_token', data.token)
      localStorage.setItem('xyz_user', JSON.stringify(next))
      setUser(next)
      return next
    },
    async register(fullName, email, password) {
      const { data } = await api.post('/auth/register', { fullName, email, password })
      const next = { email: data.email, fullName: data.fullName, roles: data.roles }
      localStorage.setItem('xyz_token', data.token)
      localStorage.setItem('xyz_user', JSON.stringify(next))
      setUser(next)
      return next
    },
    logout() {
      localStorage.removeItem('xyz_token'); localStorage.removeItem('xyz_user'); setUser(null)
    },
    hasRole(...roles) { return roles.some(role => user?.roles?.includes(role)) }
  }), [user, loading])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
