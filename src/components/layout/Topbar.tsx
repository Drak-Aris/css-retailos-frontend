import { useCallback, useRef, useState } from 'react'
import { Link, useNavigate, useRouteLoaderData } from 'react-router-dom'
import { FigmaIcon } from '../ui/FigmaIcon'
import { EmptyState } from '../ui/EmptyState'
import { ThemeToggle } from '../ui/ThemeToggle'
import { HelpModal } from './HelpModal'
import { useAuth } from '../../context/contexts'
import { useDismiss } from '../../hooks/useDismiss'
import type { shellLoader } from '../../routes/loaders'
import type { NotificationDto } from '../../types/dashboard'
import { dashboardService } from '../../services/dashboard.service'
import { formatRelative } from '../../utils/format'

interface TopbarProps {
  onToggleSidebar: () => void
  sidebarExpanded: boolean
}

export function Topbar({ onToggleSidebar, sidebarExpanded }: TopbarProps) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [openMenu, setOpenMenu] = useState<'notifications' | 'user' | null>(null)
  const [helpOpen, setHelpOpen] = useState(false)
  const close = useCallback(() => setOpenMenu(null), [])
  const notifRef = useRef<HTMLDivElement>(null)
  const userRef = useRef<HTMLDivElement>(null)
  useDismiss(notifRef, openMenu === 'notifications', close)
  useDismiss(userRef, openMenu === 'user', close)

  // Notifications chargées avec le shell (loader) : le compteur est présent dès le premier affichage.
  const initialNotifications = useRouteLoaderData<typeof shellLoader>('shell')
  const [notifications, setNotifications] = useState<NotificationDto[]>(initialNotifications ?? [])
  const unread = notifications.filter((n) => !n.read).length

  const toggle = (menu: 'notifications' | 'user') => {
    // À l'ouverture : rafraîchissement en arrière-plan (la liste actuelle reste affichée).
    if (menu === 'notifications' && openMenu !== 'notifications') {
      dashboardService.listNotifications().then(setNotifications, () => undefined)
    }
    setOpenMenu((m) => (m === menu ? null : menu))
  }

  const markAllRead = async () => {
    setNotifications((list) => list.map((n) => ({ ...n, read: true })))
    await dashboardService.markAllNotificationsRead()
  }

  const onLogout = async () => {
    close()
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <header className="topbar">
      <button
        type="button"
        className="topbar__toggle"
        onClick={onToggleSidebar}
        aria-label={sidebarExpanded ? 'Replier la barre latérale' : 'Déplier la barre latérale'}
        aria-expanded={sidebarExpanded}
        aria-controls="app-sidebar"
      >
        <FigmaIcon name="barre_laterale_button" size={20} />
      </button>

      <div className="topbar__actions">
        <div className="popover-anchor" ref={notifRef}>
          <button
            type="button"
            className="icon-btn"
            aria-label={`Notifications${unread ? ` (${unread} non lues)` : ''}`}
            aria-expanded={openMenu === 'notifications'}
            onClick={() => toggle('notifications')}
          >
            <FigmaIcon name="notification" size={20} />
            {unread > 0 && <span className="badge-dot">{unread}</span>}
          </button>
          {openMenu === 'notifications' && (
            <div className="popover popover--notifications" role="dialog" aria-label="Notifications">
              <div className="popover__header">
                <strong>Notifications</strong>
                {unread > 0 && (
                  <button type="button" className="link-btn" onClick={() => void markAllRead()}>
                    Tout marquer comme lu
                  </button>
                )}
              </div>
              {notifications.length ? (
                <ul className="notif-list">
                  {notifications.map((n) => (
                    <li key={n.id} className={`notif ${n.read ? '' : 'notif--unread'}`}>
                      <div className="notif__title">
                        {n.title}
                        <time>{formatRelative(n.createdAt)}</time>
                      </div>
                      <p>{n.body}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState compact icon="notification" title="Vous êtes à jour" description="Aucune notification pour le moment." />
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          className="icon-btn"
          aria-label="Aide et FAQ"
          aria-haspopup="dialog"
          onClick={() => {
            close()
            setHelpOpen(true)
          }}
        >
          <FigmaIcon name="faq" size={22} />
        </button>
        <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />

        <div className="popover-anchor" ref={userRef}>
          <button
            type="button"
            className="icon-btn"
            aria-label="Menu utilisateur"
            aria-expanded={openMenu === 'user'}
            onClick={() => toggle('user')}
          >
            <FigmaIcon name="User" size={22} />
          </button>
          {openMenu === 'user' && (
            <div className="popover popover--user" role="menu">
              <div className="popover__header popover__header--stack">
                <strong>
                  {user?.firstName} {user?.lastName}
                </strong>
                <span>{user?.email}</span>
              </div>
              <div className="menu-theme">
                <span>Thème</span>
                <ThemeToggle />
              </div>
              <Link to="/settings" role="menuitem" className="menu-item" onClick={close}>
                <FigmaIcon name="settings" size={18} /> Paramètres
              </Link>
              <button type="button" role="menuitem" className="menu-item menu-item--danger" onClick={() => void onLogout()}>
                Se déconnecter
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
