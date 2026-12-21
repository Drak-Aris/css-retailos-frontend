/**
 * Loaders du routeur : chaque page reçoit TOUTES ses données avant d'être affichée.
 * Pendant ce temps, la page précédente reste visible et la barre de progression avance.
 */
import { redirect, type LoaderFunctionArgs } from 'react-router-dom'
import { ApiError, AUTH_EXPIRED_EVENT, tokenStorage } from '../services/apiClient'
import { catalogService } from '../services/catalog.service'
import { dashboardService } from '../services/dashboard.service'
import { settingsService } from '../services/settings.service'

export const STOCKS_PAGE_SIZE = 5

/** Exige une session ; sur 401, purge le jeton, prévient AuthContext et renvoie vers /login. */
async function guarded<T>(fn: () => Promise<T>): Promise<T> {
  if (!tokenStorage.get()) throw redirect('/login')
  try {
    return await fn()
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      tokenStorage.clear()
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
      throw redirect('/login')
    }
    throw err
  }
}

export const shellLoader = () => guarded(() => dashboardService.listNotifications())

export const dashboardLoader = () => guarded(() => dashboardService.get())

export function productsLoader({ request }: LoaderFunctionArgs) {
  const params = new URL(request.url).searchParams
  const search = params.get('q') ?? ''
  const category = params.get('category') ?? ''
  return guarded(async () => {
    const [products, categories] = await Promise.all([
      catalogService.listProducts({ search, category: category || undefined }),
      catalogService.listCategories(),
    ])
    return { products, categories, search, category }
  })
}

export function stocksLoader({ request }: LoaderFunctionArgs) {
  const page = Math.max(1, Number(new URL(request.url).searchParams.get('page')) || 1)
  return guarded(async () => {
    const [summary, inventory] = await Promise.all([
      catalogService.stockSummary(),
      catalogService.listInventory(page, STOCKS_PAGE_SIZE),
    ])
    return { summary, inventory }
  })
}

export const profileLoader = () =>
  guarded(async () => {
    const [profile, tokens, packs] = await Promise.all([
      settingsService.getProfile(),
      settingsService.getTokenBalance(),
      settingsService.listTokenPacks(),
    ])
    return { profile, tokens, packs }
  })

export const aiConfigLoader = () => guarded(() => settingsService.getAiConfig())

export const preferencesLoader = () => guarded(() => settingsService.getPreferences())
