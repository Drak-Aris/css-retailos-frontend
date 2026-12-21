import { useEffect } from 'react'
import { Outlet, useNavigation, useRevalidator, useRouteError, isRouteErrorResponse } from 'react-router-dom'
import { loadingTracker } from '../services/loadingTracker'
import { errorMessage } from '../utils/format'

/** Relie l'état de navigation du routeur (loaders + code des pages) à la barre de progression. */
function NavigationProgress() {
  const navigation = useNavigation()
  const revalidator = useRevalidator()
  const busy = navigation.state !== 'idle' || revalidator.state !== 'idle'
  useEffect(() => {
    if (!busy) return
    loadingTracker.start()
    return loadingTracker.done
  }, [busy])
  return null
}

export function RootLayout() {
  return (
    <>
      <NavigationProgress />
      <Outlet />
    </>
  )
}

/** Erreur de chargement d'une page : message clair + nouvel essai (dans le shell). */
export function RouteError() {
  const error = useRouteError()
  const revalidator = useRevalidator()
  const message = isRouteErrorResponse(error) ? `Erreur ${error.status}` : errorMessage(error)
  return (
    <div className="card empty-state" role="alert">
      <strong>Impossible de charger cette page</strong>
      <span>{message}</span>
      <button type="button" className="btn btn--outline btn--sm" onClick={() => void revalidator.revalidate()} disabled={revalidator.state !== 'idle'}>
        {revalidator.state !== 'idle' ? 'Chargement…' : 'Réessayer'}
      </button>
    </div>
  )
}
