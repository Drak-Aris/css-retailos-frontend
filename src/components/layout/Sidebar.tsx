import { NavLink } from 'react-router-dom'
import { FigmaIcon, type FigmaIconName } from '../ui/FigmaIcon'
import { figmaAssetUrl } from '../ui/figmaAssets'

const NAV: { to: string; label: string; icon: FigmaIconName }[] = [
  { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/products', label: 'Produits', icon: 'products' },
  { to: '/stocks', label: 'Stocks', icon: 'stocks' },
  { to: '/support', label: 'Service client', icon: 'support_icon' },
  { to: '/settings', label: 'Paramètres', icon: 'settings' },
]

interface SidebarProps {
  collapsed: boolean
  mobileOpen: boolean
  onNavigate: () => void
}

export function Sidebar({ collapsed, mobileOpen, onNavigate }: SidebarProps) {
  return (
    <aside
      id="app-sidebar"
      className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''} ${mobileOpen ? 'sidebar--open' : ''}`}
      aria-label="Navigation principale"
    >
      <div className="sidebar__brand">
        <img src={figmaAssetUrl('Logo')} alt="C.S.S RetailOS" className="sidebar__logo" />
      </div>
      <nav>
        <ul className="sidebar__nav">
          {NAV.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                className={({ isActive }) => `sidebar__link ${isActive ? 'is-active' : ''}`}
                title={collapsed ? item.label : undefined}
                onClick={onNavigate}
              >
                <FigmaIcon name={item.icon} size={20} />
                <span className="sidebar__label">{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  )
}
