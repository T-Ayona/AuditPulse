import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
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
  Sparkles,
  ChevronRight,
} from 'lucide-react'

const ROUTE_TITLES = {
  '/dashboard': 'Executive Dashboard',
  '/audits': 'Audits',
  '/audits/new': 'New Audit',
  '/findings': 'Audit Findings',
  '/capas': 'Corrective Actions (CAPA)',
  '/capas/new': 'New CAPA',
  '/my-capas': 'My Assigned CAPAs',
  '/admin/users': 'User Management',
  '/admin/departments': 'Departments',
  '/admin/templates': 'Audit Templates',
  '/profile': 'Account Profile',
}

function getPageLabel(pathname) {
  if (ROUTE_TITLES[pathname]) return ROUTE_TITLES[pathname]
  if (pathname.startsWith('/audits/')) return 'Audit Workspace'
  if (pathname.startsWith('/findings/')) return 'Finding Investigation'
  if (pathname.startsWith('/capas/')) return 'CAPA Review'
  return 'AuditPulse'
}

export default function Layout() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const location = useLocation()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const initials =
    user?.name
      ?.split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || '??'

  const navLinkClass = ({ isActive }) => `nav-item${isActive ? ' active' : ''}`
  const pageTitle = getPageLabel(location.pathname)

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark">
            <ShieldCheck size={22} strokeWidth={2.3} />
          </div>
          <div>
            <h1>AuditPulse</h1>
            <p>Audit &amp; CAPA Platform</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">Workspace</div>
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
              <div className="nav-section-label" style={{ marginTop: 10 }}>Administration</div>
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

          <div className="nav-section-label" style={{ marginTop: 10 }}>Account</div>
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
          <div style={{ fontWeight: 700, color: '#6ee7b7', marginBottom: 3, display: 'flex', alignItems: 'center' }}>
            <span className="status-dot" />
            AI Scanner Active
          </div>
          <div style={{ color: '#94a3b8', lineHeight: 1.4 }}>
            Gemini 2.5 Flash · PDF, DOCX, XLSX &amp; Vision ready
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

      {/* Main */}
      <div className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <div className="topbar-breadcrumb">
              <span>{user?.department_name || 'Enterprise'}</span>
              <ChevronRight size={14} />
              <strong>{pageTitle}</strong>
            </div>
          </div>
          <div className="topbar-actions">
            <div className="topbar-pill">
              <Sparkles size={12} />
              ISO &amp; CAPA Ready
            </div>
            <ThemeToggle />
            <NotificationBell />
            <button
              onClick={() => navigate('/profile')}
              className="sidebar-avatar"
              title={user?.name}
              style={{ width: 36, height: 36, fontSize: 12, border: 'none', cursor: 'pointer' }}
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
