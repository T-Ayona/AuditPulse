import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Zap, Plus, Search, Download, AlertTriangle, ArrowRight, Loader2 } from 'lucide-react'
import api from '../api/axios'
import { useAuthStore } from '../store/authStore'
import { downloadFile } from '../utils/download'

export default function CAPAListPage() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [overdue, setOverdue] = useState(false)
  const [exporting, setExporting] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['capas', status, overdue],
    queryFn: () =>
      api
        .get('/capas', { params: { ...(status && { status }), ...(overdue && { overdue: 'true' }) } })
        .then((r) => r.data.data),
  })

  const capas = (data || []).filter((c) => !search || c.title.toLowerCase().includes(search.toLowerCase()))

  const handleExportCSV = async () => {
    setExporting(true)
    try {
      await downloadFile(`/export/capas/csv${status ? `?status=${status}` : ''}`, 'capas-export.csv')
      toast.success('CAPA CSV exported!')
    } catch (e) {
      toast.error('Failed to export CSV (requires Manager or Admin role)')
    }
    setExporting(false)
  }

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-header-title">
            <Zap size={24} color="#a78bfa" /> Corrective Actions (CAPA)
          </h1>
          <p className="page-header-sub">{data?.length || 0} tracked corrective &amp; preventive action(s)</p>
        </div>
        {['manager', 'admin'].includes(user?.role) && (
          <button id="new-capa-btn" className="btn btn-primary" onClick={() => navigate('/capas/new')}>
            <Plus size={16} /> New CAPA
          </button>
        )}
      </div>

      <div className="filters-bar">
        <div className="input-with-icon">
          <Search size={15} className="input-icon" />
          <input
            className="search-input"
            placeholder="Search CAPAs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="filter-select" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="open">Open</option>
          <option value="pending_review">Pending Review</option>
          <option value="resubmit_required">Resubmit Required</option>
          <option value="closed">Closed</option>
        </select>
        <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, color: 'var(--text-secondary)', cursor: 'pointer' }}>
          <input type="checkbox" checked={overdue} onChange={(e) => setOverdue(e.target.checked)} />
          Overdue only
        </label>
        {['manager', 'admin'].includes(user?.role) && (
          <button className="btn btn-outline btn-sm" onClick={handleExportCSV} disabled={exporting}>
            {exporting ? <Loader2 size={14} className="spin" /> : <Download size={14} />}
            Export CSV
          </button>
        )}
      </div>

      {isLoading ? (
        <div style={{ display: 'grid', gap: 12 }}>
          {[1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 72 }} />)}
        </div>
      ) : capas.length === 0 ? (
        <div className="card empty-state">
          <img src="/images/empty-audit.jpg" alt="No CAPAs" className="empty-state-img" />
          <div className="empty-state-title">No CAPAs found</div>
          <div className="empty-state-desc">CAPAs are created by managers from confirmed audit findings.</div>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>CAPA Title</th>
                  <th>Assigned To</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Due Date</th>
                  <th>Department</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {capas.map((c) => {
                  const isOd = new Date(c.due_date) < new Date() && c.status !== 'closed'
                  return (
                    <tr key={c.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/capas/${c.id}`)}>
                      <td style={{ fontWeight: 600 }}>
                        <span className="flex items-center gap-2">
                          {isOd && <AlertTriangle size={14} color="#ef4444" />}
                          {c.title}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>{c.assigned_to_name || '—'}</td>
                      <td><span className={`badge badge-${c.severity}`}>{c.severity}</span></td>
                      <td><span className={`badge badge-${c.status}`}>{c.status.replace('_', ' ')}</span></td>
                      <td
                        className="tabular-nums"
                        style={{
                          color: isOd ? '#f87171' : 'var(--text-primary)',
                          fontWeight: isOd ? 700 : 400,
                        }}
                      >
                        {new Date(c.due_date).toLocaleDateString()}
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>{c.department_name || '—'}</td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <button className="btn btn-outline btn-sm" onClick={() => navigate(`/capas/${c.id}`)}>
                          View <ArrowRight size={13} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
