import React, { createContext, useContext, useState, useEffect } from 'react'
import { getUser, setSession, clearSession } from './api'

const AuthCtx = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getUser())
  useEffect(() => { setUser(getUser()) }, [])

  const login = (token, u) => { setSession(token, u); setUser(u) }
  const logout = () => { clearSession(); setUser(null) }

  return <AuthCtx.Provider value={{ user, login, logout }}>{children}</AuthCtx.Provider>
}

export const useAuth = () => useContext(AuthCtx)
