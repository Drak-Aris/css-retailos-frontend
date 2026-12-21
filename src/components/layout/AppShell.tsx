import { useEffect, useState } from 'react'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { PageTransition } from '../motion/PageTransition'
import './layout.css'

const COLLAPSE_KEY = 'retailos.sidebar.collapsed'
const mobileQuery = () => window.matchMedia('(max-width: 900px)')

export function AppShell() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1')
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0')
  }, [collapsed])

  const toggle = () => (mobileQuery().matches ? setMobileOpen((o) => !o) : setCollapsed((c) => !c))
  const expanded = mobileQuery().matches ? mobileOpen : !collapsed

  return (
    <div className={`shell ${collapsed ? 'shell--collapsed' : ''}`}>
      <a href="#main" className="skip-link">
        Aller au contenu
      </a>
      <Sidebar collapsed={collapsed} mobileOpen={mobileOpen} onNavigate={() => setMobileOpen(false)} />
      {mobileOpen && <div className="shell__backdrop" onClick={() => setMobileOpen(false)} aria-hidden />}
      <div className="shell__main">
        <Topbar onToggleSidebar={toggle} sidebarExpanded={expanded} />
        <main id="main" className="shell__content" tabIndex={-1}>
          <PageTransition />
        </main>
      </div>
    </div>
  )
}
