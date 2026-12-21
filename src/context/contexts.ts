import { createContext, useContext } from 'react'
import type { LoginRequestDto, SignupRequestDto, UserDto } from '../types/auth'

export type ThemePreference = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

export interface ThemeContextValue {
  preference: ThemePreference
  resolved: ResolvedTheme
  setPreference: (pref: ThemePreference) => void
}

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous'

export interface AuthContextValue {
  user: UserDto | null
  status: AuthStatus
  login: (data: LoginRequestDto) => Promise<void>
  signup: (data: SignupRequestDto) => Promise<void>
  logout: () => Promise<void>
  /** Remplace l'utilisateur courant (après une mise à jour du profil). */
  updateUser: (user: UserDto) => void
}

export type ToastKind = 'success' | 'error' | 'info'

export interface ToastContextValue {
  notify: (message: string, kind?: ToastKind) => void
}

export const ToastContext = createContext<ToastContextValue | null>(null)

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast doit être utilisé dans <ToastProvider>')
  return ctx
}

export const ThemeContext = createContext<ThemeContextValue | null>(null)
export const AuthContext = createContext<AuthContextValue | null>(null)

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme doit être utilisé dans <ThemeProvider>')
  return ctx
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>')
  return ctx
}
