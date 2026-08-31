import React, { createContext, useContext, useState, useEffect } from 'react'
import { loginUser, fetchCurrentUser } from '../api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(localStorage.getItem('pcwip_auth_token'))
  const [loading, setLoading] = useState(true)

  // Verify token on mount
  useEffect(() => {
    async function initAuth() {
      const savedToken = localStorage.getItem('pcwip_auth_token')
      const savedUser = localStorage.getItem('pcwip_user_data')

      if (savedToken && savedUser) {
        try {
          setUser(JSON.parse(savedUser))
          setToken(savedToken)
          // Background re-verification
          const freshUser = await fetchCurrentUser()
          setUser(freshUser)
          localStorage.setItem('pcwip_user_data', JSON.stringify(freshUser))
        } catch (err) {
          console.warn('Session expired or invalid token:', err)
          logout()
        }
      }
      setLoading(false)
    }

    initAuth()
  }, [])

  const login = async (username, password) => {
    const data = await loginUser(username, password)
    const { access_token, user: userData } = data

    localStorage.setItem('pcwip_auth_token', access_token)
    localStorage.setItem('pcwip_user_data', JSON.stringify(userData))

    setToken(access_token)
    setUser(userData)
    return userData
  }

  const logout = () => {
    localStorage.removeItem('pcwip_auth_token')
    localStorage.removeItem('pcwip_user_data')
    setToken(null)
    setUser(null)
  }

  const value = {
    user,
    token,
    loading,
    login,
    logout,
    isAuthenticated: !!user && !!token,
    isAdmin: user?.role === 'Admin'
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
