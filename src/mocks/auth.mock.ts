import { ApiError, registerMock } from '../services/apiClient'
import type { AuthResponseDto, LoginRequestDto, SignupRequestDto, UserDto } from '../types/auth'

interface StoredUser extends UserDto {
  password: string
}

const USERS_KEY = 'retailos.mock.users'

const seed: StoredUser[] = [
  {
    id: 'u-1',
    firstName: 'Jean',
    lastName: 'Dupont',
    email: 'demo@retailos.fr',
    password: 'demo1234',
    address: '123 rue du Commerce',
    city: 'Paris',
    district: '15e arrondissement',
    country: 'FR',
    createdAt: '2026-01-15T09:00:00.000Z',
  },
]

function loadUsers(): StoredUser[] {
  try {
    const raw = localStorage.getItem(USERS_KEY)
    return raw ? (JSON.parse(raw) as StoredUser[]) : seed
  } catch {
    return seed
  }
}

function saveUsers(users: StoredUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

function toDto(stored: StoredUser): UserDto {
  const user: Partial<StoredUser> = { ...stored }
  delete user.password
  return user as UserDto
}
const tokenFor = (id: string) => `mock.${id}.${Date.now().toString(36)}`
const idFromToken = (token: string | null) => token?.split('.')[1] ?? null

registerMock('POST', '/auth/login', ({ body }): AuthResponseDto => {
  const { email, password } = body as LoginRequestDto
  const user = loadUsers().find((u) => u.email.toLowerCase() === email.trim().toLowerCase())
  if (!user || user.password !== password) throw new ApiError(401, 'Email ou mot de passe incorrect.')
  return { accessToken: tokenFor(user.id), user: toDto(user) }
})

registerMock('POST', '/auth/signup', ({ body }): AuthResponseDto => {
  const data = body as SignupRequestDto
  const users = loadUsers()
  if (users.some((u) => u.email.toLowerCase() === data.email.trim().toLowerCase())) {
    throw new ApiError(409, 'Un compte existe déjà avec cet e-mail.')
  }
  const user: StoredUser = {
    ...data,
    email: data.email.trim(),
    id: `u-${crypto.randomUUID().slice(0, 8)}`,
    createdAt: new Date().toISOString(),
  }
  saveUsers([...users, user])
  return { accessToken: tokenFor(user.id), user: toDto(user) }
})

registerMock('GET', '/auth/me', ({ token }): UserDto => {
  const id = idFromToken(token)
  const user = loadUsers().find((u) => u.id === id)
  if (!user) throw new ApiError(401, 'Session expirée.')
  return toDto(user)
})

registerMock('POST', '/auth/logout', () => undefined)

// ---------- Accès partagé (utilisé par settings.mock) ----------
export type MockUserRecord = StoredUser

/** Utilisateur correspondant au jeton courant (401 sinon). */
export function currentUser(token: string | null): StoredUser {
  const id = idFromToken(token)
  const user = loadUsers().find((u) => u.id === id)
  if (!user) throw new ApiError(401, 'Session expirée.')
  return user
}

export function saveUser(user: StoredUser): UserDto {
  saveUsers(loadUsers().map((u) => (u.id === user.id ? user : u)))
  return toDto(user)
}
