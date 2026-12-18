import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { SearchCheck, Search, Sparkles, PenLine, Repeat2, ArrowRight } from 'lucide-react'
import api from '../api/axios'

export default function FindingListPage() {
  const navigate = useNavigate()
  const [severity, setSeverity] = useState('')
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['findings', severity, status],
    queryFn: () =>
      api
        .get('/findings', { params: { ...(severity && { severity }), ...(status && { status }) } })
        .then((r) => r.data.data),
  })

  const findings = (data || []).filter(
    (f) =>
      !search ||
      f.title.toLowerCase().includes(search.toLowerCase()) ||
      (f.audit_title || '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-header-title">
            <SearchCheck size={24} color="#60a5fa" /> Audit Findings
          </h1>
          <p className="page-header-sub">
            {data?.length || 0} recorded non-conformance(s) and AI-extracted observations
          </p>
        </div>
      </div>

      <div className="filters-bar">
        <div className="input-with-icon">
          <Search size={15} className="input-icon" />
          <input
            className="search-input"
            placeholder="Search findings or audits..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="filter-select" value={severity} onChange={(e) => setSeverity(e.target.value)}>
          <option value="">All Severities</option>
          <option value="critical">Critical</option>
          <option value="major">Major</option>
          <option value="minor">Minor</option>
          <option value="observation">Observation</option>
        </select>
        <select className="filter-select" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="open">Open</option>
          <option value="capa_created">CAPA Created</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      {isLoading ? (
        <div style={{ display: 'grid', gap: 12 }}>
          {[1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 72 }} />)}
        </div>
      ) : findings.length === 0 ? (
        <div className="card empty-state">
          <img src="/images/empty-audit.jpg" alt="No findings" className="empty-state-img" />
          <div className="empty-state-title">No findings found</div>
          <div className="empty-state-desc">Try clearing filters or scan documents inside an audit.</div>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>Finding Title</th>
                  <th>Audit</th>
                  <th>Department</th>
                  <th>Severity</th>
                  <th>Source</th>
                  <th>Status</th>
                  <th>Recurring</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {findings.map((f) => (
                  <tr key={f.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/findings/${f.id}`)}>
                    <td style={{ fontWeight: 600, maxWidth: 260 }} className="truncate">{f.title}</td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{f.audit_title}</td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>{f.department_name}</td>
                    <td><span className={`badge badge-${f.severity}`}>{f.severity}</span></td>
                    <td>
                      {f.source === 'ai_suggested' ? (
                        <span className="ai-badge"><Sparkles size={10} /> AI</span>
                      ) : (
                        <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <PenLine size={12} /> Manual
                        </span>
                      )}
                    </td>
                    <td><span className={`badge badge-${f.status}`}>{f.status.replace('_', ' ')}</span></td>
                    <td>
                      {f.is_recurring ? (
                        <span className="badge badge-recurring"><Repeat2 size={11} /> Yes</span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <button className="btn btn-outline btn-sm" onClick={() => navigate(`/findings/${f.id}`)}>
                        View <ArrowRight size={13} />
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
