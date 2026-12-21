import { Outlet, useLocation } from 'react-router-dom'

/**
 * Rejoue une animation d'entrée (opacity + translate, GPU) à chaque changement de page.
 * La page n'est montée qu'une fois ses données chargées par le routeur.
 */
export function PageTransition() {
  const { pathname } = useLocation()
  return (
    <div key={pathname} className="page-transition">
      <Outlet />
    </div>
  )
}
