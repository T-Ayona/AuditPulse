import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Pin, AlertTriangle, ArrowRight, CheckCircle2, Clock } from 'lucide-react'
import api from '../api/axios'

export default function MyCapasPage() {
  const navigate = useNavigate()

  const { data, isLoading } = useQuery({
    queryKey: ['my-capas'],
    queryFn: () => api.get('/capas/my').then((r) => r.data.data),
  })

  const statusOrder = { open: 0, resubmit_required: 1, pending_review: 2, closed: 3 }
  const sorted = [...(data || [])].sort((a, b) => (statusOrder[a.status] ?? 9) - (statusOrder[b.status] ?? 9))
  const overdue = sorted.filter((c) => new Date(c.due_date) < new Date() && c.status !== 'closed')

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-header-title">
            <Pin size={24} color="#60a5fa" /> My Assigned CAPAs
          </h1>
          <p className="page-header-sub">Corrective actions assigned to you for evidence submission</p>
        </div>
      </div>

      {overdue.length > 0 && (
        <div className="overdue-banner">
          <AlertTriangle size={18} />
          You have {overdue.length} overdue CAPA{overdue.length > 1 ? 's' : ''}! Please upload evidence and submit for review immediately.
        </div>
      )}

      {isLoading ? (
        <div style={{ display: 'grid', gap: 14 }}>
          {[1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 120 }} />)}
        </div>
      ) : sorted.length === 0 ? (
        <div className="card empty-state">
          <img src="/images/empty-audit.jpg" alt="No CAPAs" className="empty-state-img" />
          <div className="empty-state-title">No CAPAs assigned to you</div>
          <div className="empty-state-desc">You will be notified by email when a corrective action is assigned.</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 14 }}>
          {sorted.map((c) => {
            const isOd = new Date(c.due_date) < new Date() && c.status !== 'closed'
            const daysLeft = Math.ceil((new Date(c.due_date) - new Date()) / 86400000)
            return (
              <div
                key={c.id}
                className="card"
                style={{
                  borderLeft: `4px solid ${
                    c.status === 'closed'
                      ? '#10b981'
                      : isOd || c.status === 'resubmit_required'
                      ? '#ef4444'
                      : c.status === 'pending_review'
                      ? '#6366f1'
                      : '#3b82f6'
                  }`,
                  cursor: 'pointer',
                }}
                onClick={() => navigate(`/capas/${c.id}`)}
              >
                <div className="flex justify-between items-center flex-wrap gap-2" style={{ marginBottom: 10 }}>
                  <div className="flex gap-2">
                    <span className={`badge badge-${c.severity}`}>{c.severity}</span>
                    <span className={`badge badge-${c.status}`}>{c.status.replace(/_/g, ' ')}</span>
                    {isOd && <span className="badge badge-critical">Overdue</span>}
                  </div>
                  <span
                    className="tabular-nums flex items-center gap-2"
                    style={{
                      fontSize: 12,
                      color: isOd ? '#f87171' : daysLeft <= 3 ? '#fbbf24' : 'var(--text-muted)',
                      fontWeight: 600,
                    }}
                  >
                    {c.status === 'closed' ? (
                      <><CheckCircle2 size={14} color="#34d399" /> Completed</>
                    ) : isOd ? (
                      <><Clock size={14} /> {Math.abs(daysLeft)} days overdue</>
                    ) : (
                      <><Clock size={14} /> {daysLeft} day{daysLeft !== 1 ? 's' : ''} left</>
                    )}
                  </span>
                </div>

                <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>{c.title}</h3>

                <div
                  style={{
                    background: 'var(--bg-input)',
                    borderRadius: 10,
                    padding: '10px 14px',
                    marginBottom: 12,
                    borderLeft: '3px solid var(--accent)',
                  }}
                >
                  <p style={{ fontSize: 10.5, color: '#60a5fa', fontWeight: 700, letterSpacing: '0.07em', marginBottom: 3 }}>
                    REQUIRED ACTION
                  </p>
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{c.required_action}</p>
                </div>

                <div className="flex justify-between items-center">
                  <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                    Due:{' '}
                    <strong className="tabular-nums" style={{ color: isOd ? '#f87171' : 'var(--text-primary)' }}>
                      {new Date(c.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </strong>
                  </span>

                  {['open', 'resubmit_required'].includes(c.status) && (
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        navigate(`/capas/${c.id}`)
                      }}
                    >
                      Upload Evidence <ArrowRight size={13} />
                    </button>
                  )}
                  {c.status === 'pending_review' && (
                    <span style={{ fontSize: 12, color: '#a5b4fc', fontWeight: 600 }}>Awaiting manager review</span>
                  )}
                  {c.status === 'closed' && (
                    <span style={{ fontSize: 12, color: '#34d399', fontWeight: 600 }}>Approved</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
