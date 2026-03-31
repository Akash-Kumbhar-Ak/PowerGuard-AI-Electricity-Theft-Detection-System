import { createContext, useContext, useState } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => localStorage.getItem('etd_user') || null)

  const login = (username, token) => {
    localStorage.setItem('etd_token', token)
    localStorage.setItem('etd_user', username)
    setUser(username)
  }

  const logout = () => {
    localStorage.removeItem('etd_token')
    localStorage.removeItem('etd_user')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
