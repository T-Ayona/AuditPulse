import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import NotificationBell from './NotificationBell'
import ThemeToggle from './ThemeToggle'
import {
  ShieldCheck,
  LayoutDashboard,
  ClipboardCheck,
  SearchCheck,
  Zap,
  Pin,
  Users,
  Building2,
  FileSpreadsheet,
  UserCircle2,
  LogOut,
  Search,
  Activity,
} from 'lucide-react'

export default function Layout() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const [globalQuery, setGlobalQuery] = useState('')

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    const q = globalQuery.trim().toLowerCase()
    if (!q) return
    if (q.includes('capa')) navigate('/capas')
    else if (q.includes('user') && user?.role === 'admin') navigate('/admin/users')
    else if (q.includes('dept') && user?.role === 'admin') navigate('/admin/departments')
    else if (q.includes('audit')) navigate('/audits')
    else navigate('/findings')
    setGlobalQuery('')
  }

  const initials =
    user?.name
      ?.split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || '??'

  const navLinkClass = ({ isActive }) => `nav-item${isActive ? ' active' : ''}`

  return (
    <div className="app-layout">
      {/* Frosted Glass Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark">
            <ShieldCheck size={22} strokeWidth={2.3} />
          </div>
          <div>
            <h1>AuditPulse</h1>
            <p>Audit &amp; Compliance</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={navLinkClass}>
            <LayoutDashboard className="nav-icon" size={18} />
            <span>Dashboard</span>
          </NavLink>

          {['auditor', 'manager', 'admin'].includes(user?.role) && (
            <NavLink to="/audits" className={navLinkClass}>
              <ClipboardCheck className="nav-icon" size={18} />
              <span>Audits</span>
            </NavLink>
          )}

          <NavLink to="/findings" className={navLinkClass}>
            <SearchCheck className="nav-icon" size={18} />
            <span>Findings</span>
          </NavLink>

          {['manager', 'admin', 'auditor'].includes(user?.role) && (
            <NavLink to="/capas" className={navLinkClass}>
              <Zap className="nav-icon" size={18} />
              <span>CAPAs</span>
            </NavLink>
          )}

          {user?.role === 'employee' && (
            <NavLink to="/my-capas" className={navLinkClass}>
              <Pin className="nav-icon" size={18} />
              <span>My CAPAs</span>
            </NavLink>
          )}

          {user?.role === 'admin' && (
            <>
              <div className="nav-section-label" style={{ marginTop: 12 }}>Administration</div>
              <NavLink to="/admin/users" className={navLinkClass}>
                <Users className="nav-icon" size={18} />
                <span>Users</span>
              </NavLink>
              <NavLink to="/admin/departments" className={navLinkClass}>
                <Building2 className="nav-icon" size={18} />
                <span>Departments</span>
              </NavLink>
              <NavLink to="/admin/templates" className={navLinkClass}>
                <FileSpreadsheet className="nav-icon" size={18} />
                <span>Templates</span>
              </NavLink>
            </>
          )}

          <div className="nav-section-label" style={{ marginTop: 12 }}>Account</div>
          <NavLink to="/profile" className={navLinkClass}>
            <UserCircle2 className="nav-icon" size={18} />
            <span>Profile</span>
          </NavLink>
          <button className="nav-item nav-item-danger" onClick={handleLogout}>
            <LogOut className="nav-icon" size={18} />
            <span>Sign Out</span>
          </button>
        </nav>

        <div className="sidebar-status-box">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 3 }}>
            <span style={{ fontWeight: 700, color: '#6ee7b7', display: 'flex', alignItems: 'center' }}>
              <span className="status-dot" />
              System Status
            </span>
            <Activity size={14} color="#34d399" />
          </div>
          <div style={{ color: '#94a3b8', lineHeight: 1.4 }}>
            All Systems Operational
          </div>
        </div>

        <div className="sidebar-user">
          <div className="sidebar-avatar">{initials}</div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{user?.name}</div>
            <div className="sidebar-user-role">{user?.role}</div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="main-content">
        <header className="topbar">
          <form className="topbar-search" onSubmit={handleSearchSubmit}>
            <Search size={16} className="topbar-search-icon" />
            <input
              type="text"
              className="topbar-search-input"
              placeholder="Search audits, findings, CAPAs, or users..."
              value={globalQuery}
              onChange={(e) => setGlobalQuery(e.target.value)}
            />
          </form>

          <div className="topbar-actions">
            <ThemeToggle />
            <NotificationBell />
            <button
              onClick={() => navigate('/profile')}
              className="sidebar-avatar"
              title={`${user?.name} (${user?.role})`}
              style={{ width: 38, height: 38, fontSize: 12.5, border: '1px solid rgba(255,255,255,0.2)', cursor: 'pointer', borderRadius: '50%' }}
            >
              {initials}
            </button>
          </div>
        </header>

        <main className="page-content fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
