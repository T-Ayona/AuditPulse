import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import api from '../../api/axios'

const AUDIT_TYPES = ['process', 'product', 'system', 'supplier', 'safety', 'environmental', 'compliance', 'other']

export default function TemplatePage() {
  const qc = useQueryClient()
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState({ name: '', audit_type: '', checklist_items: [{ id: 1, question: '', category: '' }] })

  const { data: templates, isLoading } = useQuery({
    queryKey: ['templates'],
    queryFn: () => api.get('/templates').then(r => r.data.data),
  })

  const create = useMutation({
    mutationFn: (d) => api.post('/templates', d),
    onSuccess: () => {
      toast.success('Template created!')
      setModal(null)
      setForm({ name: '', audit_type: '', checklist_items: [{ id: 1, question: '', category: '' }] })
      qc.invalidateQueries(['templates'])
    },
    onError: (e) => toast.error(e.response?.data?.error?.message || 'Failed'),
  })

  const deactivate = useMutation({
    mutationFn: (id) => api.patch(`/templates/${id}/deactivate`),
    onSuccess: () => { toast.success('Template deactivated'); qc.invalidateQueries(['templates']) },
  })

  const addItem = () => setForm(f => ({
    ...f,
    checklist_items: [...f.checklist_items, { id: f.checklist_items.length + 1, question: '', category: '' }]
  }))

  const removeItem = (i) => setForm(f => ({ ...f, checklist_items: f.checklist_items.filter((_, idx) => idx !== i) }))

  const updateItem = (i, field, val) => setForm(f => ({
    ...f,
    checklist_items: f.checklist_items.map((item, idx) => idx === i ? { ...item, [field]: val } : item)
  }))

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-header-title">📝 Audit Templates</h1>
          <p className="page-header-sub">Reusable checklists for structured audits</p>
        </div>
        <button id="new-template-btn" className="btn btn-primary" onClick={() => setModal('create')}>+ New Template</button>
      </div>

      {isLoading ? (
        <div style={{ display: 'grid', gap: 12 }}>{[1,2].map(i => <div key={i} className="skeleton" style={{ height: 100 }} />)}</div>
      ) : templates?.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📝</div>
          <div className="empty-state-title">No templates yet</div>
          <div className="empty-state-desc">Create your first audit checklist template.</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 14 }}>
          {(templates || []).map(t => {
            const items = typeof t.checklist_items === 'string' ? JSON.parse(t.checklist_items) : (t.checklist_items || [])
            return (
              <div key={t.id} className="card">
                <div className="flex justify-between items-center" style={{ marginBottom: 12 }}>
                  <div>
                    <div className="flex gap-2 items-center" style={{ marginBottom: 4 }}>
                      <h3 style={{ fontSize: 17, fontWeight: 700 }}>{t.name}</h3>
                      {!t.is_active && <span className="badge badge-draft">Inactive</span>}
                    </div>
                    <div className="flex gap-2">
                      <span className="badge badge-in_progress" style={{ textTransform: 'capitalize' }}>{t.audit_type}</span>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{items.length} checklist item{items.length !== 1 ? 's' : ''}</span>
                    </div>
                  </div>
                  {t.is_active && (
                    <button className="btn btn-outline btn-sm" style={{ color: 'var(--danger)' }}
                      onClick={() => { if (confirm('Deactivate this template?')) deactivate.mutate(t.id) }}>
                      Deactivate
                    </button>
                  )}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {items.slice(0, 4).map((item, i) => (
                    <span key={i} style={{ fontSize: 12, padding: '3px 10px', background: 'var(--bg-input)', borderRadius: 20, color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
                      {item.question?.slice(0, 45) || `Item ${i + 1}`}
                    </span>
                  ))}
                  {items.length > 4 && <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>+{items.length - 4} more</span>}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Create Modal */}
      {modal === 'create' && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" style={{ maxWidth: 680 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">📝 New Audit Template</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setModal(null)}>✕</button>
            </div>

            <div className="form-row" style={{ marginBottom: 16 }}>
              <div className="form-group">
                <label className="form-label">Template Name *</label>
                <input className="form-input" placeholder="e.g. Monthly Safety Audit" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Audit Type *</label>
                <select className="form-select" value={form.audit_type} onChange={e => setForm(f => ({ ...f, audit_type: e.target.value }))}>
                  <option value="">Select type...</option>
                  {AUDIT_TYPES.map(t => <option key={t} value={t} style={{ textTransform: 'capitalize' }}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                </select>
              </div>
            </div>

            <div style={{ marginBottom: 12 }}>
              <div className="flex justify-between items-center" style={{ marginBottom: 10 }}>
                <label className="form-label" style={{ margin: 0 }}>Checklist Items ({form.checklist_items.length})</label>
                <button className="btn btn-outline btn-sm" onClick={addItem}>+ Add Item</button>
              </div>
              <div style={{ display: 'grid', gap: 10, maxHeight: 320, overflowY: 'auto', paddingRight: 4 }}>
                {form.checklist_items.map((item, i) => (
                  <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: 8, alignItems: 'center', padding: '10px 12px', background: 'var(--bg-input)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
                    <input className="form-input" placeholder={`Question ${i + 1}...`} style={{ margin: 0 }}
                      value={item.question} onChange={e => updateItem(i, 'question', e.target.value)} />
                    <input className="form-input" placeholder="Category" style={{ margin: 0, width: 120 }}
                      value={item.category} onChange={e => updateItem(i, 'category', e.target.value)} />
                    <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)', padding: '6px 8px' }} onClick={() => removeItem(i)}>✕</button>
                  </div>
                ))}
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setModal(null)}>Cancel</button>
              <button id="create-template-submit" className="btn btn-primary"
                onClick={() => create.mutate({ ...form, checklist_items: form.checklist_items.filter(i => i.question) })}
                disabled={create.isPending || !form.name || !form.audit_type}>
                {create.isPending ? 'Creating...' : 'Create Template'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
