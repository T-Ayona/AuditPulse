import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import api from '../../api/axios'

export default function DepartmentPage() {
  const qc = useQueryClient()
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState({ name: '', description: '', manager_id: '' })

  const { data: depts, isLoading } = useQuery({
    queryKey: ['departments'],
    queryFn: () => api.get('/departments').then(r => r.data.data),
  })
  const { data: managers } = useQuery({
    queryKey: ['managers'],
    queryFn: () => api.get('/users', { params: { role: 'manager' } }).then(r => r.data.data),
  })

  const create = useMutation({
    mutationFn: (d) => api.post('/departments', d),
    onSuccess: () => { toast.success('Department created!'); setModal(null); setForm({ name: '', description: '', manager_id: '' }); qc.invalidateQueries(['departments']) },
    onError: (e) => toast.error(e.response?.data?.error?.message || 'Failed'),
  })

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-header-title">🏢 Departments</h1>
          <p className="page-header-sub">{depts?.length || 0} departments</p>
        </div>
        <button id="new-dept-btn" className="btn btn-primary" onClick={() => setModal('create')}>+ New Department</button>
      </div>

      {isLoading ? (
        <div className="grid-3">{[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 120 }} />)}</div>
      ) : (
        <div className="grid-3">
          {(depts || []).map(d => (
            <div key={d.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: 'linear-gradient(135deg,#3b82f6,#6366f1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>🏢</div>
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 700 }}>{d.name}</h3>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{d.user_count || 0} member{d.user_count !== 1 ? 's' : ''}</p>
                </div>
              </div>
              {d.description && <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{d.description}</p>}
              {d.manager_name && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 10px', background: 'var(--bg-input)', borderRadius: 'var(--radius)' }}>
                  <span style={{ fontSize: 12 }}>👔</span>
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{d.manager_name}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {modal === 'create' && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">+ New Department</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Department Name *</label>
              <input className="form-input" placeholder="e.g. Quality Assurance" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" rows={2} placeholder="Brief description..." value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Department Manager</label>
              <select className="form-select" value={form.manager_id} onChange={e => setForm(f => ({ ...f, manager_id: e.target.value }))}>
                <option value="">No manager assigned</option>
                {(managers || []).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setModal(null)}>Cancel</button>
              <button id="create-dept-submit" className="btn btn-primary" onClick={() => create.mutate(form)} disabled={create.isPending || !form.name}>
                {create.isPending ? 'Creating...' : 'Create Department'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
