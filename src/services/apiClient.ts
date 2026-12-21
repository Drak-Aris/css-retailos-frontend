/**
 * Client HTTP typé. Avec VITE_USE_MOCK=true (défaut en dev), les requêtes sont
 * servies par les handlers enregistrés via `registerMock` au lieu du réseau.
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

export interface MockRequest {
  method: HttpMethod
  path: string
  body: unknown
  token: string | null
  /** Segments dynamiques (`/products/:id` → `params.id`). */
  params: Record<string, string>
  query: URLSearchParams
}

type MockHandler = (req: MockRequest) => unknown | Promise<unknown>

const TOKEN_KEY = 'retailos.token'
/** Événement window émis quand une requête protégée renvoie 401. */
export const AUTH_EXPIRED_EVENT = 'retailos:auth-expired'
const BASE_URL = (import.meta.env.VITE_API_URL ?? '/api').replace(/\/$/, '')
export const USE_MOCK = (import.meta.env.VITE_USE_MOCK ?? 'true') === 'true'
const MOCK_LATENCY_MS = 350

interface MockRoute {
  method: HttpMethod
  segments: string[]
  handler: MockHandler
}

const mockRoutes: MockRoute[] = []

export function registerMock(method: HttpMethod, path: string, handler: MockHandler): void {
  mockRoutes.push({ method, segments: path.split('/').filter(Boolean), handler })
}

function matchMock(method: HttpMethod, pathname: string) {
  const parts = pathname.split('/').filter(Boolean)
  // Les routes statiques passent avant les routes paramétrées (/products/categories vs /products/:id).
  const candidates = mockRoutes
    .filter((r) => r.method === method && r.segments.length === parts.length)
    .sort((a, b) => a.segments.filter((s) => s.startsWith(':')).length - b.segments.filter((s) => s.startsWith(':')).length)
  for (const route of candidates) {
    const params: Record<string, string> = {}
    const ok = route.segments.every((seg, i) => {
      if (seg.startsWith(':')) {
        params[seg.slice(1)] = decodeURIComponent(parts[i])
        return true
      }
      return seg === parts[i]
    })
    if (ok) return { handler: route.handler, params }
  }
  return null
}

export const tokenStorage = {
  get: (): string | null => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

async function mockRequest<T>(method: HttpMethod, path: string, body: unknown): Promise<T> {
  const [pathname, search = ''] = path.split('?')
  const match = matchMock(method, pathname)
  await new Promise((r) => setTimeout(r, MOCK_LATENCY_MS))
  if (!match) throw new ApiError(404, `Mock introuvable : ${method} ${pathname}`)
  // Clonage pour simuler une sérialisation réseau.
  const result = await match.handler({
    method,
    path: pathname,
    body: body === undefined ? undefined : structuredClone(body),
    token: tokenStorage.get(),
    params: match.params,
    query: new URLSearchParams(search),
  })
  return (result === undefined ? undefined : structuredClone(result)) as T
}

async function httpRequest<T>(method: HttpMethod, path: string, body: unknown): Promise<T> {
  const token = tokenStorage.get()
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  const isJson = res.headers.get('content-type')?.includes('application/json')
  const payload: unknown = isJson ? await res.json() : undefined

  if (!res.ok) {
    const message =
      payload && typeof payload === 'object' && 'message' in payload
        ? String(payload.message)
        : `Erreur ${res.status}`
    throw new ApiError(res.status, message, payload)
  }
  return payload as T
}

function request<T>(method: HttpMethod, path: string, body?: unknown): Promise<T> {
  const promise = USE_MOCK ? mockRequest<T>(method, path, body) : httpRequest<T>(method, path, body)
  return loadingTracker.track(promise)
}

export const apiClient = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body),
  delete: <T>(path: string) => request<T>('DELETE', path),
}
