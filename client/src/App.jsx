import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import AuditListPage from './pages/AuditListPage'
import AuditDetailPage from './pages/AuditDetailPage'
import CreateAuditPage from './pages/CreateAuditPage'
import FindingListPage from './pages/FindingListPage'
import FindingDetailPage from './pages/FindingDetailPage'
import CAPAListPage from './pages/CAPAListPage'
import CreateCAPAPage from './pages/CreateCAPAPage'
import CAPADetailPage from './pages/CAPADetailPage'
import MyCapasPage from './pages/MyCapasPage'
import UserManagementPage from './pages/admin/UserManagementPage'
import DepartmentPage from './pages/admin/DepartmentPage'
import TemplatePage from './pages/admin/TemplatePage'
import ProfilePage from './pages/ProfilePage'

function ProtectedRoute({ children, roles }) {
  const { token, user } = useAuthStore()
  if (!token) return <Navigate to="/login" replace />
  if (roles && user && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />
  return children
}

export default function App() {
  const { token } = useAuthStore()

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={token ? <Navigate to="/dashboard" replace /> : <LoginPage />} />

        <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />

          <Route path="audits" element={<ProtectedRoute roles={['auditor','manager','admin']}><AuditListPage /></ProtectedRoute>} />
          <Route path="audits/new" element={<ProtectedRoute roles={['auditor','admin']}><CreateAuditPage /></ProtectedRoute>} />
          <Route path="audits/:id" element={<ProtectedRoute roles={['auditor','manager','admin']}><AuditDetailPage /></ProtectedRoute>} />

          <Route path="findings" element={<FindingListPage />} />
          <Route path="findings/:id" element={<FindingDetailPage />} />

          <Route path="capas" element={<ProtectedRoute roles={['manager','admin','auditor']}><CAPAListPage /></ProtectedRoute>} />
          <Route path="capas/new" element={<ProtectedRoute roles={['manager','admin']}><CreateCAPAPage /></ProtectedRoute>} />
          <Route path="capas/:id" element={<CAPADetailPage />} />

          <Route path="my-capas" element={<ProtectedRoute roles={['employee']}><MyCapasPage /></ProtectedRoute>} />

          <Route path="admin/users" element={<ProtectedRoute roles={['admin']}><UserManagementPage /></ProtectedRoute>} />
          <Route path="admin/departments" element={<ProtectedRoute roles={['admin']}><DepartmentPage /></ProtectedRoute>} />
          <Route path="admin/templates" element={<ProtectedRoute roles={['admin']}><TemplatePage /></ProtectedRoute>} />

          <Route path="profile" element={<ProfilePage />} />
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
