/**
 * Client HTTP typé vers le backend RetailOS (NestJS + PostgreSQL).
 * Contrat complet : backend_specs.md à la racine du projet.
 *
 * - URL de base : VITE_API_URL (défaut http://localhost:8080/api).
 * - JSON en entrée/sortie, jeton `Authorization: Bearer <token>`.
 * - Erreurs normalisées en `ApiError` (statut + message lisible en français).
 */

import { loadingTracker } from './loadingTracker'

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export class ApiError extends Error {
  status: number
  details?: unknown

  constructor(status: number, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

const TOKEN_KEY = 'retailos.token'
/** Événement window émis quand une requête protégée renvoie 401. */
export const AUTH_EXPIRED_EVENT = 'retailos:auth-expired'
export const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8080/api').replace(/\/$/, '')

export const tokenStorage = {
  get: (): string | null => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

const STATUS_FALLBACK: Record<number, string> = {
  400: 'Requête invalide.',
  401: 'Session expirée. Veuillez vous reconnecter.',
  403: 'Action non autorisée.',
  404: 'Ressource introuvable.',
  409: 'Conflit avec des données existantes.',
  413: 'Fichier trop volumineux.',
  422: 'Certaines informations sont invalides.',
  429: 'Trop de tentatives. Réessayez dans quelques minutes.',
}

/**
 * Extrait un message lisible du corps d'erreur.
 * Format attendu : `{ message, details? }` (backend_specs.md §0). Par robustesse, accepte aussi le format
 * natif NestJS `{ message: string[] }` (premier élément) et `{ detail }`.
 */
function errorMessageFrom(status: number, payload: unknown): string {
  if (payload && typeof payload === 'object') {
    const p = payload as { message?: unknown; detail?: unknown }
    if (typeof p.message === 'string' && p.message) return p.message
    if (Array.isArray(p.message) && typeof p.message[0] === 'string') return p.message[0]
    if (typeof p.detail === 'string' && p.detail) return p.detail
    if (Array.isArray(p.detail) && p.detail.length) {
      const first = p.detail[0] as { msg?: unknown }
      if (typeof first?.msg === 'string') return first.msg
    }
  }
  return STATUS_FALLBACK[status] ?? (status >= 500 ? 'Erreur du serveur. Réessayez plus tard.' : `Erreur ${status}`)
}

async function httpRequest<T>(method: HttpMethod, path: string, body: unknown): Promise<T> {
  const token = tokenStorage.get()
  // FormData : le navigateur écrit lui-même l'en-tête multipart.
  const isForm = body instanceof FormData
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: isForm ? body : body !== undefined ? JSON.stringify(body) : undefined,
  })

  const isJson = res.headers.get('content-type')?.includes('application/json')
  const payload: unknown = res.status !== 204 && isJson ? await res.json() : undefined

  if (!res.ok) throw new ApiError(res.status, errorMessageFrom(res.status, payload), payload)
  return payload as T
}

function request<T>(method: HttpMethod, path: string, body?: unknown): Promise<T> {
  return loadingTracker.track(httpRequest<T>(method, path, body))
}

export const apiClient = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body),
  delete: <T>(path: string) => request<T>('DELETE', path),
}
