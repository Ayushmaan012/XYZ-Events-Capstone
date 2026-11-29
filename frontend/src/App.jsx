import { useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Activity, CalendarDays, ChartNoAxesCombined, ClipboardList, Compass, LayoutDashboard, LogOut, Menu, ShieldCheck, Ticket, Users, X } from 'lucide-react'
import { useAuth } from './auth'
import { AuthPage } from './pages/AuthPage'
import { Dashboard } from './pages/Dashboard'
import { EventsPage } from './pages/EventsPage'
import { BookingsPage } from './pages/BookingsPage'
import { UsersPage } from './pages/UsersPage'
import { ReportsPage } from './pages/ReportsPage'

function Protected({ children, roles }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="loading-screen">Loading your workspace…</div>
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.some(r => user.roles?.includes(r))) return <Navigate to="/" replace />
  return children
}

function Shell({ children }) {
  const { user, logout, hasRole } = useAuth()
  const [open, setOpen] = useState(false)
  const nav = useNavigate()
  const location = useLocation()
  const manager = hasRole('SuperAdmin', 'EventOrganiser')
  const admin = hasRole('SuperAdmin')
  const links = [
    { to: '/', label: 'Overview', icon: LayoutDashboard },
    { to: '/events', label: manager ? 'Manage events' : 'Explore events', icon: CalendarDays },
    ...(manager ? [{ to: '/reports', label: 'Reports', icon: ChartNoAxesCombined }] : [{ to: '/bookings', label: 'My bookings', icon: Ticket }]),
    ...(admin ? [{ to: '/users', label: 'User management', icon: Users }] : [])
  ]
  const titles = { '/': 'Overview', '/events': manager ? 'Event management' : 'Discover events', '/bookings': 'My bookings', '/users': 'User management', '/reports': 'Reports' }
  return <div className="app-shell">
    <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><Activity size={20}/></div><div><b>XYZ Events</b><small>EVENT PLATFORM</small></div><button className="mobile-close" onClick={() => setOpen(false)}><X/></button></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>{links.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Icon size={18}/><span>{label}</span></NavLink>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><ShieldCheck size={18}/><b>Secure workspace</b><p>Role-based access is enabled for your account.</p></div><div className="profile-row"><div className="avatar">{user?.fullName?.[0]?.toUpperCase() || 'U'}</div><div className="profile-meta"><b>{user?.fullName}</b><small>{user?.roles?.[0] || 'Participant'}</small></div><button className="icon-button" title="Sign out" onClick={() => { logout(); nav('/login') }}><LogOut size={17}/></button></div></div>
    </aside>
    {open && <div className="sidebar-scrim" onClick={() => setOpen(false)} />}
    <main className="main-area">
      <header className="topbar"><button className="menu-button" onClick={() => setOpen(true)}><Menu/></button><div><div className="eyebrow">XYZ EVENTS / {titles[location.pathname] || 'WORKSPACE'}</div><h1>{titles[location.pathname] || 'Workspace'}</h1></div><div className="topbar-right"><span className="online-dot"/> <span>Workspace active</span><div className="avatar avatar-small">{user?.fullName?.[0]?.toUpperCase() || 'U'}</div></div></header>
      <section className="page-content">{children}</section>
      <footer className="footer">© {new Date().getFullYear()} XYZ Events Pvt Ltd <span>Event operations, made simpler.</span></footer>
    </main>
  </div>
}

export default function App() {
  const { user } = useAuth()
  return <Routes>
    <Route path="/login" element={user ? <Navigate to="/" replace/> : <AuthPage mode="login"/>}/>
    <Route path="/register" element={user ? <Navigate to="/" replace/> : <AuthPage mode="register"/>}/>
    <Route path="/*" element={<Protected><Shell><Routes>
      <Route path="/" element={<Dashboard/>}/>
      <Route path="/events" element={<EventsPage/>}/>
      <Route path="/bookings" element={<Protected roles={['Participant']}><BookingsPage/></Protected>}/>
      <Route path="/users" element={<Protected roles={['SuperAdmin']}><UsersPage/></Protected>}/>
      <Route path="/reports" element={<Protected roles={['SuperAdmin','EventOrganiser']}><ReportsPage/></Protected>}/>
      <Route path="*" element={<Navigate to="/" replace/>}/>
    </Routes></Shell></Protected>}/>
  </Routes>
}
