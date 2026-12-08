import { NavLink, Outlet } from 'react-router-dom'
import { PwaNotice } from './PwaNotice'

const navigation = [
  { to: '/', label: 'Áttekintés', end: true },
  { to: '/tanulas', label: 'Tanulás' },
  { to: '/gyakorlas', label: 'Gyakorlás' },
  { to: '/ismetles', label: 'Ismétlés' },
  { to: '/vizsga', label: 'Vizsga' },
  { to: '/haladas', label: 'Haladás' },
]

export function AppShell() {
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <NavLink className="brand-lockup" to="/" aria-label="Építőalapok, áttekintés">
          <span className="brand-mark" aria-hidden="true"><span /><span /><span /></span>
          <span className="brand-name">Építőalapok</span>
        </NavLink>
        <p className="sidebar-caption">Szakmai gyakorlás</p>
        <nav className="primary-nav" aria-label="Fő navigáció">
          {navigation.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              {...(end === undefined ? {} : { end })}
              className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}
            >
              <span className="nav-indicator" aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className="local-storage-icon" aria-hidden="true">H</span>
          <p>A haladás ezen az eszközön, helyben tárolódik.</p>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="mobile-brand">
            <span className="brand-mark" aria-hidden="true"><span /><span /><span /></span>
            <span className="brand-name">Építőalapok</span>
          </div>
          <span className="topbar-context">Építési munkák eszközei, szerszámai</span>
        </header>
        <PwaNotice />
        <main className="page-content" id="main-content">
          <Outlet />
        </main>
      </div>

      <nav className="mobile-nav" aria-label="Mobil navigáció">
        {navigation.map(({ to, label, end }) => (
          <NavLink
            key={to}
            to={to}
            {...(end === undefined ? {} : { end })}
            className={({ isActive }) => `mobile-nav-link${isActive ? ' is-active' : ''}`}
          >
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
