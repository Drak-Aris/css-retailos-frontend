import { ApiError, registerMock } from '../services/apiClient'
import type {
  AddressUpdateDto,
  AiConfigDto,
  AiConfigUpdateDto,
  PersonalInfoUpdateDto,
  SupportMessageDto,
  SupportTicketDto,
  SystemPreferencesDto,
  TokenBalanceDto,
  TokenPackDto,
} from '../types/settings'
import { currentUser, saveUser } from './auth.mock'
import { newId } from './db'

/** Réglages mock par utilisateur, persistés dans localStorage. */
interface UserSettings {
  tokens: TokenBalanceDto
  ai: AiConfigDto
  preferences: SystemPreferencesDto
}

const key = (userId: string) => `retailos.mock.settings.${userId}`

function load(userId: string): UserSettings {
  try {
    const raw = localStorage.getItem(key(userId))
    if (raw) return JSON.parse(raw) as UserSettings
  } catch {
    /* valeurs par défaut */
  }
  return {
    tokens: { remaining: 50_000, total: 100_000 },
    ai: { tone: 'professional', automationThreshold: 85, lastSyncAt: new Date(Date.now() - 2 * 3600_000).toISOString() },
    preferences: { theme: 'system', language: 'fr', timezone: 'Europe/Paris' },
  }
}

function save(userId: string, s: UserSettings) {
  localStorage.setItem(key(userId), JSON.stringify(s))
}

function withSettings<T>(token: string | null, fn: (s: UserSettings) => T): T {
  const { id } = currentUser(token)
  const s = load(id)
  const result = fn(s)
  save(id, s)
  return result
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PACKS: TokenPackDto[] = [
  { id: 'pack-25k', tokens: 25_000, price: 5_000 },
  { id: 'pack-50k', tokens: 50_000, price: 9_000 },
  { id: 'pack-100k', tokens: 100_000, price: 16_000 },
]

// ---------- Profil ----------
registerMock('GET', '/me/profile', ({ token }) => saveUser(currentUser(token)))

registerMock('PATCH', '/me/profile', ({ token, body }) => {
  const data = body as PersonalInfoUpdateDto
  if (!data.firstName?.trim() || !data.lastName?.trim()) throw new ApiError(422, 'Prénom et nom sont requis.')
  if (!EMAIL_RE.test(data.email?.trim() ?? '')) throw new ApiError(422, 'Adresse e-mail invalide.')
  const user = currentUser(token)
  return saveUser({ ...user, ...data, email: data.email.trim() })
})

registerMock('PATCH', '/me/address', ({ token, body }) => {
  const data = body as AddressUpdateDto
  return saveUser({ ...currentUser(token), ...data })
})

registerMock('PUT', '/me/avatar', ({ token, body }) => {
  const { dataUrl } = body as { dataUrl: string }
  if (!dataUrl?.startsWith('data:image/')) throw new ApiError(422, 'Format d’image non supporté.')
  return saveUser({ ...currentUser(token), avatarUrl: dataUrl })
})

// ---------- Tokens ----------
registerMock('GET', '/me/tokens', ({ token }) => withSettings(token, (s) => s.tokens))
registerMock('GET', '/tokens/packs', () => PACKS)
registerMock('POST', '/me/tokens/purchases', ({ token, body }) => {
  const pack = PACKS.find((p) => p.id === (body as { packId: string }).packId)
  if (!pack) throw new ApiError(404, 'Pack introuvable.')
  return withSettings(token, (s) => {
    s.tokens.remaining += pack.tokens
    s.tokens.total = Math.max(s.tokens.total, s.tokens.remaining)
    return s.tokens
  })
})

// ---------- Support ----------
registerMock('POST', '/support/tickets', ({ token, body }): SupportTicketDto => {
  currentUser(token)
  const data = body as SupportMessageDto
  if (!data.message?.trim() || data.message.trim().length < 10) {
    throw new ApiError(422, 'Votre message doit contenir au moins 10 caractères.')
  }
  return { ...data, id: newId('t'), status: 'open', createdAt: new Date().toISOString() }
})

// ---------- Configuration IA ----------
registerMock('GET', '/settings/ai', ({ token }) => withSettings(token, (s) => s.ai))
registerMock('PUT', '/settings/ai', ({ token, body }) => {
  const data = body as AiConfigUpdateDto
  if (data.automationThreshold < 0 || data.automationThreshold > 100) throw new ApiError(422, 'Seuil invalide.')
  return withSettings(token, (s) => {
    s.ai = { ...s.ai, ...data }
    return s.ai
  })
})
registerMock('POST', '/settings/ai/sync', async ({ token }) => {
  await new Promise((r) => setTimeout(r, 900)) // synchronisation plus longue
  return withSettings(token, (s) => {
    s.ai.lastSyncAt = new Date().toISOString()
    return s.ai
  })
})

// ---------- Préférences ----------
registerMock('GET', '/me/preferences', ({ token }) => withSettings(token, (s) => s.preferences))
registerMock('PUT', '/me/preferences', ({ token, body }) =>
  withSettings(token, (s) => {
    s.preferences = body as SystemPreferencesDto
    return s.preferences
  }),
)
