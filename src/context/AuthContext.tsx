import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AuthContext, type AuthStatus } from './contexts'
import { authService } from '../services/auth.service'
import { ApiError, AUTH_EXPIRED_EVENT, tokenStorage } from '../services/apiClient'
import type { AuthResponseDto, LoginRequestDto, SignupRequestDto, UserDto } from '../types/auth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserDto | null>(null)
  const [status, setStatus] = useState<AuthStatus>(() => (tokenStorage.get() ? 'loading' : 'anonymous'))

  // Restauration de session au démarrage.
  useEffect(() => {
    if (!tokenStorage.get()) return
    let cancelled = false
    authService
      .me()
      .then((u) => {
        if (cancelled) return
        setUser(u)
        setStatus('authenticated')
      })
      .catch((err: unknown) => {
        if (cancelled) return
        // Le jeton n'est effacé que s'il est refusé (401) : un backend momentanément injoignable
        // ne doit pas déconnecter l'utilisateur définitivement.
        if (err instanceof ApiError && err.status === 401) tokenStorage.clear()
        setStatus('anonymous')
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Session expirée détectée par un loader (401) : repasser en anonyme.
  useEffect(() => {
    const onExpired = () => {
      setUser(null)
      setStatus('anonymous')
    }
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired)
  }, [])

  const applySession = useCallback(({ accessToken, user: u }: AuthResponseDto) => {
    tokenStorage.set(accessToken)
    setUser(u)
    setStatus('authenticated')
  }, [])

  const login = useCallback(
    async (data: LoginRequestDto) => applySession(await authService.login(data)),
    [applySession],
  )

  const signup = useCallback(
    async (data: SignupRequestDto) => applySession(await authService.signup(data)),
    [applySession],
  )

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } finally {
      tokenStorage.clear()
      setUser(null)
      setStatus('anonymous')
    }
  }, [])

  const updateUser = useCallback((u: UserDto) => setUser(u), [])

  const value = useMemo(
    () => ({ user, status, login, signup, logout, updateUser }),
    [user, status, login, signup, logout, updateUser],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
