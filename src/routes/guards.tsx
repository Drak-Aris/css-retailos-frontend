import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/contexts'
import { RouteLoading } from '../components/motion/TopLoadingBar'

/** Routes accessibles uniquement connecté ; sinon redirection vers /login (avec retour). */
export function ProtectedRoute() {
  const { status } = useAuth()
  const location = useLocation()
  // Restauration de session en cours : rien n'est affiché, la barre de progression avance.
  if (status === 'loading') return <RouteLoading />
  if (status === 'anonymous') return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  return <Outlet />
}

/** Routes réservées aux visiteurs (login/signup) ; un utilisateur connecté est renvoyé au dashboard. */
export function PublicOnlyRoute() {
  const { status } = useAuth()
  if (status === 'loading') return <RouteLoading />
  if (status === 'authenticated') return <Navigate to="/dashboard" replace />
  return <Outlet />
}
