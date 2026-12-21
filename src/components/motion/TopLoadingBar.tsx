import { useEffect, useSyncExternalStore } from 'react'
import { loadingTracker } from '../../services/loadingTracker'
import './loading-bar.css'

/** Barre de progression fixée en haut de la fenêtre, pilotée par loadingTracker. */
export function TopLoadingBar() {
  const phase = useSyncExternalStore(loadingTracker.subscribe, loadingTracker.getPhase)
  return (
    <div
      className={`loading-bar loading-bar--${phase}`}
      role="progressbar"
      aria-label="Chargement de la page"
      aria-hidden={phase === 'idle'}
      aria-busy={phase === 'loading'}
    >
      {/* `key` relance l'animation de remplissage à chaque nouveau chargement */}
      {phase !== 'idle' && <span key={phase === 'loading' ? 'l' : 'f'} className="loading-bar__fill" />}
    </div>
  )
}

/** Fallback de Suspense : signale le chargement d'une page (code splitting) à la barre. */
export function RouteLoading() {
  useEffect(() => {
    loadingTracker.start()
    return loadingTracker.done
  }, [])
  return null
}
