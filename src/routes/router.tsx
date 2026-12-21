import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom'
import { RouteLoading } from '../components/motion/TopLoadingBar'
import { ProtectedRoute, PublicOnlyRoute } from './guards'
import { RootLayout, RouteError } from './RootLayout'
import {
  aiConfigLoader,
  dashboardLoader,
  preferencesLoader,
  productsLoader,
  profileLoader,
  shellLoader,
  stocksLoader,
} from './loaders'

/**
 * Chaque page est chargée via `lazy` (code) + `loader` (données), en parallèle :
 * la navigation n'est validée — et la page affichée — que lorsque les deux sont prêts.
 */
const page = (load: () => Promise<{ default: React.ComponentType }>) => async () => ({ Component: (await load()).default })

const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    hydrateFallbackElement: <RouteLoading />,
    errorElement: <RouteError />,
    children: [
      {
        element: <PublicOnlyRoute />,
        children: [
          { path: '/login', lazy: page(() => import('../pages/LoginPage')) },
          { path: '/signup', lazy: page(() => import('../pages/SignupPage')) },
        ],
      },
      {
        element: <ProtectedRoute />,
        children: [
          {
            id: 'shell',
            loader: shellLoader,
            // Les notifications sont rafraîchies par la Topbar elle-même.
            shouldRevalidate: () => false,
            lazy: async () => ({ Component: (await import('../components/layout/AppShell')).AppShell }),
            children: [
              { path: '/dashboard', loader: dashboardLoader, errorElement: <RouteError />, lazy: page(() => import('../pages/DashboardPage')) },
              { path: '/products', loader: productsLoader, errorElement: <RouteError />, lazy: page(() => import('../pages/ProductsPage')) },
              { path: '/stocks', loader: stocksLoader, errorElement: <RouteError />, lazy: page(() => import('../pages/StocksPage')) },
              {
                path: '/support',
                lazy: async () => {
                  const { default: ComingSoonPage } = await import('../pages/ComingSoonPage')
                  return { element: <ComingSoonPage title="Service client" icon="support_icon" /> }
                },
              },
              {
                path: '/settings',
                lazy: page(() => import('../pages/settings/SettingsPage')),
                children: [
                  { index: true, element: <Navigate to="/settings/profile" replace /> },
                  { path: 'profile', loader: profileLoader, errorElement: <RouteError />, lazy: page(() => import('../pages/settings/UserProfileTab')) },
                  { path: 'configuration', loader: aiConfigLoader, errorElement: <RouteError />, lazy: page(() => import('../pages/settings/ConfigurationsTab')) },
                  { path: 'preferences', loader: preferencesLoader, errorElement: <RouteError />, lazy: page(() => import('../pages/settings/SystemPreferencesTab')) },
                  { path: '*', element: <Navigate to="/settings/profile" replace /> },
                ],
              },
            ],
          },
        ],
      },
      { path: '*', element: <Navigate to="/dashboard" replace /> },
    ],
  },
]

let router: ReturnType<typeof createBrowserRouter> | undefined

/**
 * Création différée : `createBrowserRouter` lance immédiatement les loaders de l'URL courante.
 * Il doit donc être créé APRÈS le démarrage de l'app (mocks enregistrés dans main.tsx).
 */
export function getRouter() {
  router ??= createBrowserRouter(routes)
  return router
}
