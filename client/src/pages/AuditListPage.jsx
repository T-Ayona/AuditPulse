import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { ClipboardCheck, Plus, Search, FileText, ArrowRight } from 'lucide-react'
import api from '../api/axios'
import { useAuthStore } from '../store/authStore'

export default function AuditListPage() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['audits', status],
    queryFn: () => api.get('/audits', { params: status ? { status } : {} }).then((r) => r.data.data),
  })

  const audits = (data || []).filter(
    (a) =>
      !search ||
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      (a.department_name || '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-header-title">
            <ClipboardCheck size={24} color="#60a5fa" /> Audits
          </h1>
          <p className="page-header-sub">
            {data?.length || 0} audit record(s) · Click any audit to upload documents, run AI scanning, or export reports
          </p>
        </div>
        {['auditor', 'admin'].includes(user?.role) && (
          <button id="new-audit-btn" className="btn btn-primary" onClick={() => navigate('/audits/new')}>
            <Plus size={16} /> New Audit
          </button>
        )}
      </div>

      <div className="filters-bar">
        <div className="input-with-icon">
          <Search size={15} className="input-icon" />
          <input
            className="search-input"
            placeholder="Search audits or departments..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="filter-select" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      {isLoading ? (
        <div style={{ display: 'grid', gap: 12 }}>
          {[1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 72 }} />)}
        </div>
      ) : audits.length === 0 ? (
        <div className="card empty-state">
          <img src="/images/empty-audit.jpg" alt="No audits" className="empty-state-img" />
          <div className="empty-state-title">No audits found</div>
          <div className="empty-state-desc">
            {['auditor', 'admin'].includes(user?.role)
              ? 'Create your first audit to start uploading documents and generating reports.'
              : 'No audits match the current filters.'}
          </div>
          {['auditor', 'admin'].includes(user?.role) && (
            <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => navigate('/audits/new')}>
              <Plus size={15} /> Create Audit
            </button>
          )}
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>Audit Title</th>
                  <th>Department</th>
                  <th>Lead Auditor</th>
                  <th>Audit Date</th>
                  <th>Docs</th>
                  <th>Findings</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {audits.map((a) => (
                  <tr key={a.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/audits/${a.id}`)}>
                    <td style={{ fontWeight: 600 }}>{a.title}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{a.department_name}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{a.auditor_name}</td>
                    <td className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {new Date(a.audit_date).toLocaleDateString()}
                    </td>
                    <td>
                      <span className="flex items-center gap-2 text-muted tabular-nums" style={{ fontSize: 13 }}>
                        <FileText size={13} /> {a.document_count || 0}
                      </span>
                    </td>
                    <td>
                      <span
                        className="tabular-nums"
                        style={{
                          fontWeight: 700,
                          color: Number(a.finding_count) > 0 ? '#fbbf24' : 'var(--text-muted)',
                        }}
                      >
                        {a.finding_count || 0}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${a.status}`}>{a.status.replace('_', ' ')}</span>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <button className="btn btn-outline btn-sm" onClick={() => navigate(`/audits/${a.id}`)}>
                        Open <ArrowRight size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
