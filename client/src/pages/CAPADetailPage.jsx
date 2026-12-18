import { useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useDropzone } from 'react-dropzone'
import toast from 'react-hot-toast'
import api from '../api/axios'
import { useAuthStore } from '../store/authStore'
import { formatDistanceToNow } from 'date-fns'

export default function CAPADetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const qc = useQueryClient()
  const [rejectModal, setRejectModal] = useState(false)
  const [rejectComment, setRejectComment] = useState('')
  const [evidenceDesc, setEvidenceDesc] = useState('')
  const [uploading, setUploading] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['capa', id],
    queryFn: () => api.get(`/capas/${id}`).then(r => r.data.data),
  })

  const submit = useMutation({
    mutationFn: () => api.patch(`/capas/${id}/submit`),
    onSuccess: () => { toast.success('Submitted for review!'); qc.invalidateQueries(['capa', id]) },
    onError: (e) => toast.error(e.response?.data?.error?.message || 'Failed'),
  })

  const approve = useMutation({
    mutationFn: () => api.patch(`/capas/${id}/approve`),
    onSuccess: () => { toast.success('CAPA approved and closed!'); qc.invalidateQueries(['capa', id]) },
    onError: (e) => toast.error(e.response?.data?.error?.message || 'Failed'),
  })

  const reject = useMutation({
    mutationFn: () => api.patch(`/capas/${id}/reject`, { comment: rejectComment }),
    onSuccess: () => { toast.success('CAPA rejected'); setRejectModal(false); qc.invalidateQueries(['capa', id]) },
    onError: (e) => toast.error(e.response?.data?.error?.message || 'Failed'),
  })

  const onDrop = useCallback(async (accepted) => {
    if (!accepted.length) return
    setUploading(true)
    for (const file of accepted) {
      const fd = new FormData()
      fd.append('file', file)
      if (evidenceDesc) fd.append('description', evidenceDesc)
      try {
        await api.post(`/capas/${id}/evidence`, fd, { headers: { 'Content-Type': 'multipart/form-data' } })
        toast.success(`${file.name} uploaded`)
      } catch (e) {
        toast.error(`Failed: ${file.name}`)
      }
    }
    setUploading(false)
    qc.invalidateQueries(['capa', id])
  }, [id, evidenceDesc, qc])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop })

  if (isLoading) return <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>
  if (!data) return <div className="alert alert-danger">CAPA not found</div>

  const isEmployee = user?.role === 'employee'
  const isManager = ['manager', 'admin'].includes(user?.role)
  const isOverdue = new Date(data.due_date) < new Date() && data.status !== 'closed'
  const canUpload = isEmployee && ['open', 'resubmit_required'].includes(data.status) && data.assigned_to === user?.id
  const canSubmit = canUpload && (data.evidence?.length > 0)
  const canReview = isManager && data.status === 'pending_review'

  const statusSteps = ['open', 'pending_review', 'closed']
  const currentStep = data.status === 'resubmit_required' ? 1 : statusSteps.indexOf(data.status)

  return (
    <div className="fade-in">
      <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: 16 }}>← Back</button>

      {isOverdue && (
        <div className="overdue-banner">
          🚨 This CAPA is OVERDUE by {Math.floor((new Date() - new Date(data.due_date)) / 86400000)} day(s)
        </div>
      )}

      {data.status === 'resubmit_required' && (
        <div className="alert alert-danger" style={{ marginBottom: 20 }}>
          ❌ <strong>Rejected:</strong> {data.rejection_comment}
        </div>
      )}

      <div className="grid-2" style={{ marginBottom: 24 }}>
        {/* Main details */}
        <div className="card">
          <div style={{ marginBottom: 16 }}>
            <div className="flex gap-2 items-center" style={{ marginBottom: 8 }}>
              <span className={`badge badge-${data.severity}`}>{data.severity}</span>
              <span className={`badge badge-${data.status}`}>{data.status.replace(/_/g, ' ')}</span>
            </div>
            <h1 style={{ fontSize: 22, fontWeight: 800 }}>{data.title}</h1>
          </div>

          <div style={{ marginBottom: 16 }}>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, marginBottom: 4 }}>PROBLEM DESCRIPTION</p>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{data.description}</p>
          </div>

          <div style={{ background: 'var(--bg-input)', borderRadius: 'var(--radius)', padding: 16, marginBottom: 16, borderLeft: '3px solid var(--accent)' }}>
            <p style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 700, marginBottom: 6 }}>REQUIRED ACTION</p>
            <p style={{ fontSize: 14, lineHeight: 1.6 }}>{data.required_action}</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {[
              ['Assigned To', data.assigned_to_name],
              ['Created By', data.created_by_name],
              ['Due Date', new Date(data.due_date).toLocaleDateString()],
              ['Department', data.department_name || '—'],
            ].map(([k, v]) => (
              <div key={k}>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>{k}</p>
                <p style={{ fontSize: 14, marginTop: 2 }}>{v}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Progress & Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Progress Steps */}
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 16 }}>Progress</h3>
            {[
              { label: 'Open', desc: 'CAPA created, awaiting action', icon: '📋' },
              { label: 'Under Review', desc: 'Evidence submitted by employee', icon: '⏳' },
              { label: 'Closed', desc: 'Manager approved — resolved', icon: '✅' },
            ].map((step, i) => (
              <div key={i} style={{ display: 'flex', gap: 12, marginBottom: i < 2 ? 16 : 0, alignItems: 'flex-start' }}>
                <div style={{
                  width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14,
                  background: i <= currentStep ? 'linear-gradient(135deg,#3b82f6,#6366f1)' : 'var(--bg-input)',
                  border: i === currentStep ? '2px solid var(--accent)' : '2px solid var(--border)',
                }}>{i <= currentStep ? step.icon : i + 1}</div>
                <div>
                  <p style={{ fontSize: 14, fontWeight: 600, color: i <= currentStep ? 'var(--text-primary)' : 'var(--text-muted)' }}>{step.label}</p>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{step.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Action Buttons */}
          {canReview && (
            <div className="card" style={{ border: '1px solid rgba(99,102,241,0.3)' }}>
              <h3 className="card-title" style={{ marginBottom: 16 }}>👔 Manager Review</h3>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>Review the submitted evidence below, then approve or reject.</p>
              <div style={{ display: 'flex', gap: 10 }}>
                <button id="approve-btn" className="btn btn-success w-full" onClick={() => approve.mutate()} disabled={approve.isPending}>
                  ✓ Approve
                </button>
                <button id="reject-btn" className="btn btn-danger w-full" onClick={() => setRejectModal(true)}>
                  ✗ Reject
                </button>
              </div>
            </div>
          )}

          {canSubmit && (
            <div className="card" style={{ border: '1px solid rgba(16,185,129,0.3)' }}>
              <button id="submit-capa-btn" className="btn btn-success w-full" onClick={() => submit.mutate()} disabled={submit.isPending}>
                {submit.isPending ? 'Submitting...' : '📨 Submit for Manager Review'}
              </button>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8, textAlign: 'center' }}>Evidence uploaded — ready to submit</p>
            </div>
          )}
        </div>
      </div>

      {/* Evidence Section */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-header">
          <h3 className="card-title">📎 Evidence ({data.evidence?.length || 0} files)</h3>
        </div>

        {canUpload && (
          <>
            <div className="form-group">
              <label className="form-label">Evidence Description</label>
              <input className="form-input" placeholder="Describe what was done to resolve this issue..."
                value={evidenceDesc} onChange={e => setEvidenceDesc(e.target.value)} />
            </div>
            <div {...getRootProps()} className={`upload-zone${isDragActive ? ' dragging' : ''}`} style={{ marginBottom: 20 }}>
              <input {...getInputProps()} />
              <div className="upload-zone-icon">📎</div>
              <div className="upload-zone-text">{uploading ? 'Uploading...' : 'Drop evidence files here or click to browse'}</div>
              <div className="upload-zone-sub">Photos, documents, inspection records, etc.</div>
            </div>
          </>
        )}

        {data.evidence?.length === 0 ? (
          <div className="empty-state" style={{ padding: '30px 20px' }}>
            <div className="empty-state-icon">📎</div>
            <div className="empty-state-title">No evidence uploaded yet</div>
            {isEmployee && <div className="empty-state-desc">Upload photos or documents proving the corrective action was completed.</div>}
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {data.evidence.map(ev => (
              <div key={ev.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', background: 'var(--bg-input)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
                <span style={{ fontSize: 24 }}>{ev.file_type?.includes('image') ? '🖼️' : ev.file_type?.includes('pdf') ? '📄' : '📊'}</span>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: 14, fontWeight: 600 }}>{ev.file_name}</p>
                  {ev.description && <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{ev.description}</p>}
                  <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                    By {ev.uploaded_by_name} · {formatDistanceToNow(new Date(ev.uploaded_at), { addSuffix: true })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reject Modal */}
      {rejectModal && (
        <div className="modal-overlay" onClick={() => setRejectModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">✗ Reject CAPA</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setRejectModal(false)}>✕</button>
            </div>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 16 }}>
              The employee will be notified with your rejection reason and asked to resubmit.
            </p>
            <div className="form-group">
              <label className="form-label">Rejection Reason *</label>
              <textarea className="form-textarea" placeholder="Explain what is missing or insufficient..."
                value={rejectComment} onChange={e => setRejectComment(e.target.value)} rows={4} />
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setRejectModal(false)}>Cancel</button>
              <button id="confirm-reject-btn" className="btn btn-danger" onClick={() => reject.mutate()} disabled={!rejectComment || reject.isPending}>
                {reject.isPending ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
