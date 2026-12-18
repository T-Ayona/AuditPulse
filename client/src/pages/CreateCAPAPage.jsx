import { useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import api from '../api/axios'

export default function CreateCAPAPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const findingId = params.get('finding_id')

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: { finding_id: findingId || '' }
  })

  const { data: findings } = useQuery({
    queryKey: ['confirmed-findings'],
    queryFn: () => api.get('/findings', { params: { status: 'open' } }).then(r => r.data.data.filter(f => f.confirmed_by)),
  })

  const { data: employees } = useQuery({
    queryKey: ['employees'],
    queryFn: () => api.get('/users', { params: { role: 'employee' } }).then(r => r.data.data),
  })

  const create = useMutation({
    mutationFn: (data) => api.post('/capas', data),
    onSuccess: (res) => { toast.success('CAPA created and employee notified!'); navigate(`/capas/${res.data.data.id}`) },
    onError: (e) => toast.error(e.response?.data?.error?.message || 'Failed to create CAPA'),
  })

  const today = new Date().toISOString().split('T')[0]
  const minDate = new Date()
  minDate.setDate(minDate.getDate() + 1)

  return (
    <div className="fade-in" style={{ maxWidth: 720 }}>
      <div className="page-header">
        <div>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/capas')} style={{ marginBottom: 8 }}>← Back</button>
          <h1 className="page-header-title">⚡ New Corrective Action</h1>
          <p className="page-header-sub">Create a CAPA from a confirmed finding and assign to an employee</p>
        </div>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit(d => create.mutate(d))}>
          <div className="form-group">
            <label className="form-label">Linked Finding (optional)</label>
            <select className="form-select" {...register('finding_id')}>
              <option value="">No finding link — standalone CAPA</option>
              {(findings || []).map(f => (
                <option key={f.id} value={f.id}>{f.title} [{f.severity}]</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">CAPA Title *</label>
            <input className="form-input" placeholder="e.g. Fire Extinguisher Records Missing — Corrective Action"
              {...register('title', { required: 'Title is required' })} />
            {errors.title && <p className="form-error">{errors.title.message}</p>}
          </div>

          <div className="form-group">
            <label className="form-label">Problem Description *</label>
            <textarea className="form-textarea" rows={3} placeholder="Describe the non-conformance or issue..."
              {...register('description', { required: 'Description is required' })} />
            {errors.description && <p className="form-error">{errors.description.message}</p>}
          </div>

          <div className="form-group">
            <label className="form-label">Required Action *</label>
            <textarea className="form-textarea" rows={3} placeholder="Specific actions the employee must take to resolve this issue..."
              {...register('required_action', { required: 'Required action is required' })} />
            {errors.required_action && <p className="form-error">{errors.required_action.message}</p>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Severity *</label>
              <select className="form-select" {...register('severity', { required: 'Severity is required' })}>
                <option value="">Select severity...</option>
                <option value="critical">🔴 Critical</option>
                <option value="major">🟠 Major</option>
                <option value="minor">🟡 Minor</option>
                <option value="observation">🔵 Observation</option>
              </select>
              {errors.severity && <p className="form-error">{errors.severity.message}</p>}
            </div>

            <div className="form-group">
              <label className="form-label">Due Date *</label>
              <input type="date" className="form-input" min={minDate.toISOString().split('T')[0]}
                {...register('due_date', { required: 'Due date is required' })} />
              {errors.due_date && <p className="form-error">{errors.due_date.message}</p>}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Assign To (Employee) *</label>
            <select className="form-select" {...register('assigned_to', { required: 'Please assign an employee' })}>
              <option value="">Select employee...</option>
              {(employees || []).map(e => (
                <option key={e.id} value={e.id}>{e.name} — {e.department_name || 'No dept'}</option>
              ))}
            </select>
            {errors.assigned_to && <p className="form-error">{errors.assigned_to.message}</p>}
          </div>

          <div className="alert alert-info">
            ℹ️ The employee will receive an email notification with all CAPA details and the due date.
          </div>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 8 }}>
            <button type="button" className="btn btn-outline" onClick={() => navigate('/capas')}>Cancel</button>
            <button id="create-capa-submit" type="submit" className="btn btn-primary" disabled={create.isPending}>
              {create.isPending ? 'Creating...' : '⚡ Create & Assign CAPA'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
