import { useCallback, useEffect, useState } from 'react'
import AuthContext from './AuthContext'
import api from './api'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const refreshUser = useCallback(async () => {
    const { data } = await api.get('/auth/me')
    setUser(data.user)
    return data.user
  }, [])

  useEffect(() => {
    let active = true
    api.get('/auth/me')
      .then(({ data }) => {
        if (active) setUser(data.user)
      })
      .catch((error) => {
        if (active && error.response?.status !== 401) {
          console.error('Could not restore the current session:', error.message)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  return <AuthContext.Provider value={{ user, setUser, loading, refreshUser }}>{children}</AuthContext.Provider>
}
