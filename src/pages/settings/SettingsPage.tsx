import { NavLink, Outlet } from 'react-router-dom'
import './settings.css'

// Chemins absolus : en React Router v7, un lien relatif dans une route imbriquée
// se résout depuis l'URL courante (/settings/profile + "configuration" → mauvais chemin).
const TABS = [
  { to: '/settings/profile', label: 'Profil utilisateur' },
  { to: '/settings/configuration', label: 'Configuration' },
  { to: '/settings/preferences', label: 'Préférences système' },
]

export default function SettingsPage() {
  return (
    <div className="settings">
      <nav className="settings-tabs" aria-label="Sections des paramètres">
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to} className={({ isActive }) => `settings-tab ${isActive ? 'is-active' : ''}`}>
            {t.label}
          </NavLink>
        ))}
      </nav>
      {/* L'onglet n'est affiché qu'une fois ses données chargées (loader). */}
      <Outlet />
    </div>
  )
}
