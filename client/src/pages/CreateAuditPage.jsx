import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import api from '../api/axios'

export default function CreateAuditPage() {
  const navigate = useNavigate()
  const { register, handleSubmit, watch, formState: { errors } } = useForm()
  const templateId = watch('template_id')

  const { data: depts } = useQuery({ queryKey: ['departments-list'], queryFn: () => api.get('/departments').then(r => r.data.data) })
  const { data: templates } = useQuery({ queryKey: ['templates-list'], queryFn: () => api.get('/templates').then(r => r.data.data) })

  const create = useMutation({
    mutationFn: (data) => api.post('/audits', data),
    onSuccess: (res) => { toast.success('Audit created!'); navigate(`/audits/${res.data.data.id}`) },
    onError: (err) => toast.error(err.response?.data?.error?.message || 'Failed to create audit'),
  })

  return (
    <div className="fade-in" style={{ maxWidth: 720 }}>
      <div className="page-header">
        <div>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/audits')} style={{ marginBottom: 8 }}>← Back</button>
          <h1 className="page-header-title">📋 New Audit</h1>
        </div>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit(data => create.mutate(data))}>
          <div className="form-group">
            <label className="form-label">Audit Title *</label>
            <input className="form-input" placeholder="e.g. Q3 Safety Inspection 2024" {...register('title', { required: 'Title is required' })} />
            {errors.title && <p className="form-error">{errors.title.message}</p>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Department *</label>
              <select className="form-select" {...register('department_id', { required: 'Department is required' })}>
                <option value="">Select department...</option>
                {(depts || []).map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              {errors.department_id && <p className="form-error">{errors.department_id.message}</p>}
            </div>

            <div className="form-group">
              <label className="form-label">Audit Date *</label>
              <input type="date" className="form-input" {...register('audit_date', { required: 'Date is required' })} />
              {errors.audit_date && <p className="form-error">{errors.audit_date.message}</p>}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Checklist Template (optional)</label>
            <select className="form-select" {...register('template_id')}>
              <option value="">No template — add findings manually</option>
              {(templates || []).map(t => <option key={t.id} value={t.id}>{t.name} ({t.audit_type})</option>)}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea className="form-textarea" placeholder="Any general notes about this audit..." {...register('notes')} />
          </div>

          <div className="modal-footer" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-outline" onClick={() => navigate('/audits')}>Cancel</button>
            <button id="create-audit-submit" type="submit" className="btn btn-primary" disabled={create.isPending}>
              {create.isPending ? 'Creating...' : 'Create Audit →'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
