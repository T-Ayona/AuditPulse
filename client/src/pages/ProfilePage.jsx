import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import api from '../api/axios'
import { useAuthStore } from '../store/authStore'

export default function ProfilePage() {
  const { user, setAuth } = useAuthStore()
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '', confirm: '' })
  const [pwError, setPwError] = useState('')

  const changePw = useMutation({
    mutationFn: (d) => api.post('/auth/change-password', d),
    onSuccess: () => { toast.success('Password changed successfully!'); setPwForm({ current_password: '', new_password: '', confirm: '' }) },
    onError: (e) => setPwError(e.response?.data?.error?.message || 'Failed to change password'),
  })

  const handleChangePw = (e) => {
    e.preventDefault()
    setPwError('')
    if (pwForm.new_password !== pwForm.confirm) { setPwError('New passwords do not match'); return }
    if (pwForm.new_password.length < 8) { setPwError('Password must be at least 8 characters'); return }
    changePw.mutate({ current_password: pwForm.current_password, new_password: pwForm.new_password })
  }

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '??'
  const roleColors = { admin: '#ef4444', auditor: '#3b82f6', manager: '#8b5cf6', employee: '#10b981' }

  return (
    <div className="fade-in" style={{ maxWidth: 680 }}>
      <div className="page-header">
        <h1 className="page-header-title">👤 My Profile</h1>
      </div>

      {/* Profile Card */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, marginBottom: 24 }}>
          <div style={{
            width: 80, height: 80, borderRadius: '50%',
            background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 28, fontWeight: 800, color: '#fff',
            boxShadow: '0 0 30px rgba(59,130,246,0.3)',
          }}>{initials}</div>
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 800 }}>{user?.name}</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>{user?.email}</p>
            <span style={{
              display: 'inline-block', marginTop: 6, padding: '2px 12px', borderRadius: 20,
              background: `${roleColors[user?.role]}20`, color: roleColors[user?.role],
              border: `1px solid ${roleColors[user?.role]}40`, fontSize: 12, fontWeight: 700, textTransform: 'capitalize',
            }}>{user?.role}</span>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, padding: 16, background: 'var(--bg-input)', borderRadius: 'var(--radius)' }}>
          {[
            ['Email', user?.email],
            ['Role', user?.role],
            ['Department', user?.department_name || 'Not assigned'],
            ['Account Status', 'Active'],
          ].map(([k, v]) => (
            <div key={k}>
              <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>{k}</p>
              <p style={{ fontSize: 14, marginTop: 4, textTransform: 'capitalize' }}>{v}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Change Password */}
      <div className="card">
        <h3 className="card-title" style={{ marginBottom: 20 }}>🔐 Change Password</h3>
        <form onSubmit={handleChangePw}>
          <div className="form-group">
            <label className="form-label">Current Password</label>
            <input type="password" className="form-input" placeholder="••••••••"
              value={pwForm.current_password} onChange={e => setPwForm(f => ({ ...f, current_password: e.target.value }))} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">New Password</label>
              <input type="password" className="form-input" placeholder="Min. 8 characters"
                value={pwForm.new_password} onChange={e => setPwForm(f => ({ ...f, new_password: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm New Password</label>
              <input type="password" className="form-input" placeholder="Repeat new password"
                value={pwForm.confirm} onChange={e => setPwForm(f => ({ ...f, confirm: e.target.value }))} />
            </div>
          </div>
          {pwError && <div className="alert alert-danger">{pwError}</div>}
          <button id="change-pw-btn" type="submit" className="btn btn-primary" disabled={changePw.isPending}>
            {changePw.isPending ? 'Changing...' : '🔐 Change Password'}
          </button>
        </form>
      </div>
    </div>
  )
}
