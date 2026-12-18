import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  ResponsiveContainer,
  Legend,
  CartesianGrid,
} from 'recharts'
import {
  ClipboardCheck,
  SearchCheck,
  AlertOctagon,
  Zap,
  Clock,
  CheckCircle2,
  Plus,
  Sparkles,
  TrendingUp,
  BarChart3,
  PieChart as PieIcon,
  Target,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react'
import api from '../api/axios'
import { useAuthStore } from '../store/authStore'
import { useThemeStore } from '../store/themeStore'

const PIE_COLORS = {
  open: '#f59e0b',
  pending_review: '#6366f1',
  resubmit_required: '#ef4444',
  closed: '#10b981',
}
const SEV_COLORS = {
  critical: '#ef4444',
  major: '#f97316',
  minor: '#eab308',
  observation: '#3b82f6',
}

const CustomTooltip = ({ active, payload, label, isLight }) => {
  if (!active || !payload?.length) return null
  return (
    <div
      style={{
        background: isLight ? '#ffffff' : '#0b1325',
        border: isLight ? '1px solid #e2e8f0' : '1px solid rgba(148,163,184,0.22)',
        borderRadius: 10,
        padding: '10px 14px',
        fontSize: 12.5,
        boxShadow: isLight ? '0 8px 24px rgba(15,23,42,0.12)' : '0 8px 24px rgba(0,0,0,0.45)',
      }}
    >
      {label && <p style={{ color: isLight ? '#475569' : '#94a3b8', marginBottom: 4, fontWeight: 600 }}>{label}</p>}
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color || (isLight ? '#0f172a' : '#f1f5f9'), fontWeight: 600 }}>
          {p.name}: <span className="tabular-nums">{p.value}</span>
        </p>
      ))}
    </div>
  )
}

export default function DashboardPage() {
  const { user } = useAuthStore()
  const theme = useThemeStore((s) => s.theme)
  const isLight = theme === 'light'
  const gridStroke = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(148,163,184,0.08)'
  const tickFill = isLight ? '#475569' : '#7c8da6'
  const legendFill = isLight ? '#334155' : '#94a3b8'
  const navigate = useNavigate()
  const isEmployee = user?.role === 'employee'
  const canCreateAudit = ['auditor', 'admin'].includes(user?.role)

  const { data: stats } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => api.get('/dashboard/stats').then((r) => r.data.data),
  })
  const { data: byDept } = useQuery({
    queryKey: ['findings-by-dept'],
    queryFn: () => api.get('/dashboard/charts/findings-by-dept').then((r) => r.data.data),
    enabled: !isEmployee,
  })
  const { data: capaStatus } = useQuery({
    queryKey: ['capa-status'],
    queryFn: () => api.get('/dashboard/charts/capa-status').then((r) => r.data.data),
    enabled: !isEmployee,
  })
  const { data: auditsTime } = useQuery({
    queryKey: ['audits-time'],
    queryFn: () => api.get('/dashboard/charts/audits-over-time').then((r) => r.data.data),
    enabled: !isEmployee,
  })
  const { data: severity } = useQuery({
    queryKey: ['severity-breakdown'],
    queryFn: () => api.get('/dashboard/charts/severity-breakdown').then((r) => r.data.data),
    enabled: !isEmployee,
  })
  const { data: overdueData } = useQuery({
    queryKey: ['overdue-capas'],
    queryFn: () => api.get('/dashboard/overdue-capas').then((r) => r.data.data),
    enabled: !isEmployee,
  })

  // Lightweight compliance health score derived from real stats
  const complianceScore = isEmployee
    ? Math.max(0, 100 - (Number(stats?.my_overdue_capas || 0) * 18))
    : Math.max(
        42,
        Math.min(
          100,
          100 - Number(stats?.critical_findings || 0) * 10 - Number(stats?.overdue_capas || 0) * 6 + Number(stats?.closed_this_month || 0) * 3
        )
      )

  const scoreColor = complianceScore >= 85 ? '#34d399' : complianceScore >= 65 ? '#fbbf24' : '#f87171'

  return (
    <div className="fade-in">
      {/* Hero Banner with custom image */}
      <section className="dashboard-hero">
        <img
          src="/images/dashboard-banner.jpg"
          alt="Audit compliance command banner"
          className="dashboard-hero-bg"
        />
        <div className="dashboard-hero-scrim" />

        <div className="dashboard-hero-content">
          <div className="hero-eyebrow">
            <ShieldCheck size={12} /> Engineering Compliance Command Center
          </div>
          <h1>Welcome back, {user?.name?.split(' ')[0] || 'User'}</h1>
          <p>
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}{' '}
            · Real-time visibility across audits, AI-scanned findings, and corrective actions.
          </p>

          <div className="dashboard-hero-actions" style={{ marginTop: 18 }}>
            {canCreateAudit && (
              <button className="btn btn-primary" onClick={() => navigate('/audits/new')}>
                <Plus size={16} /> New Audit
              </button>
            )}
            {!isEmployee ? (
              <button className="btn btn-ai" onClick={() => navigate('/audits')}>
                <Sparkles size={15} /> Scan Documents
              </button>
            ) : (
              <button className="btn btn-primary" onClick={() => navigate('/my-capas')}>
                <Zap size={15} /> View My CAPAs
              </button>
            )}
            {['manager', 'admin'].includes(user?.role) && (
              <button className="btn btn-outline" onClick={() => navigate('/capas/new')}>
                Create CAPA
              </button>
            )}
          </div>
        </div>

        <div className="compliance-ring-card">
          <div
            style={{
              width: 60,
              height: 60,
              borderRadius: '50%',
              background: `conic-gradient(${scoreColor} ${complianceScore * 3.6}deg, rgba(148,163,184,0.22) 0deg)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <div
              className="compliance-ring-inner tabular-nums"
              style={{
                width: 46,
                height: 46,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: 13,
                color: scoreColor,
              }}
            >
              {complianceScore}%
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
              Health Index
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>
              {complianceScore >= 85 ? 'Strong Posture' : complianceScore >= 65 ? 'Needs Attention' : 'Action Required'}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
              Based on open risks
            </div>
          </div>
        </div>
      </section>

      {/* KPI Cards */}
      {isEmployee ? (
        <div className="stats-grid">
          <StatCard label="Open CAPAs" value={stats?.my_open_capas ?? '—'} color="orange" Icon={Zap} />
          <StatCard label="Overdue CAPAs" value={stats?.my_overdue_capas ?? '—'} color="red" Icon={Clock} />
          <StatCard label="Pending Review" value={stats?.my_pending_capas ?? '—'} color="purple" Icon={SearchCheck} />
          <StatCard label="Completed" value={stats?.my_closed_capas ?? '—'} color="green" Icon={CheckCircle2} />
        </div>
      ) : (
        <div className="stats-grid">
          <StatCard label="Total Audits" value={stats?.total_audits ?? '—'} color="blue" Icon={ClipboardCheck} />
          <StatCard label="Open Findings" value={stats?.open_findings ?? '—'} color="orange" Icon={SearchCheck} />
          <StatCard label="Critical Findings" value={stats?.critical_findings ?? '—'} color="red" Icon={AlertOctagon} />
          <StatCard label="Open CAPAs" value={stats?.open_capas ?? '—'} color="purple" Icon={Zap} />
          <StatCard label="Overdue CAPAs" value={stats?.overdue_capas ?? '—'} color="red" Icon={Clock} />
          <StatCard label="Closed This Month" value={stats?.closed_this_month ?? '—'} color="green" Icon={CheckCircle2} />
        </div>
      )}

      {!isEmployee && (
        <>
          {/* Charts Row 1 */}
          <div className="grid-2" style={{ marginBottom: 20 }}>
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title"><BarChart3 size={17} color="#60a5fa" /> Findings by Department</h3>
                  <p className="card-sub">Stacked severity distribution across business units</p>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={byDept || []} barSize={28}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="department" tick={{ fill: tickFill, fontSize: 11.5 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: tickFill, fontSize: 11.5 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip isLight={isLight} />} cursor={{ fill: 'rgba(59,130,246,0.06)' }} />
                  <Bar dataKey="critical" stackId="a" fill="#ef4444" name="Critical" />
                  <Bar dataKey="major" stackId="a" fill="#f97316" name="Major" />
                  <Bar dataKey="minor" stackId="a" fill="#eab308" name="Minor" />
                  <Bar dataKey="observation" stackId="a" fill="#3b82f6" name="Observation" radius={[5, 5, 0, 0]} />
                  <Legend formatter={(v) => <span style={{ color: legendFill, fontSize: 11.5 }}>{v}</span>} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title"><PieIcon size={17} color="#a78bfa" /> CAPA Status Distribution</h3>
                  <p className="card-sub">Current workflow progress of corrective actions</p>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={capaStatus || []}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    outerRadius={86}
                    innerRadius={52}
                    paddingAngle={4}
                    stroke="none"
                  >
                    {(capaStatus || []).map((entry, i) => (
                      <Cell key={i} fill={PIE_COLORS[entry.status] || '#64748b'} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip isLight={isLight} />} />
                  <Legend
                    formatter={(v) => (
                      <span style={{ color: legendFill, fontSize: 11.5, textTransform: 'capitalize' }}>
                        {v?.replace(/_/g, ' ')}
                      </span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Charts Row 2 */}
          <div className="grid-2" style={{ marginBottom: 20 }}>
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title"><TrendingUp size={17} color="#22d3ee" /> Audits Over Time</h3>
                  <p className="card-sub">Inspection activity across the last 12 months</p>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={215}>
                <AreaChart data={auditsTime || []}>
                  <defs>
                    <linearGradient id="auditArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: tickFill, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: tickFill, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip isLight={isLight} />} />
                  <Area type="monotone" dataKey="count" stroke="#22d3ee" strokeWidth={2.5} fill="url(#auditArea)" name="Audits" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title"><Target size={17} color="#fb923c" /> Severity Breakdown</h3>
                  <p className="card-sub">Volume of recorded findings by risk rating</p>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={215}>
                <BarChart data={severity || []} barSize={28} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                  <XAxis type="number" tick={{ fill: tickFill, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <YAxis
                    dataKey="severity"
                    type="category"
                    tick={{ fill: legendFill, fontSize: 12, textTransform: 'capitalize' }}
                    width={90}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<CustomTooltip isLight={isLight} />} />
                  <Bar dataKey="count" name="Findings" radius={[0, 6, 6, 0]}>
                    {(severity || []).map((entry, i) => (
                      <Cell key={i} fill={SEV_COLORS[entry.severity] || '#64748b'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Overdue CAPAs Table */}
          {overdueData?.length > 0 && (
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title" style={{ color: 'var(--danger)' }}>
                    <AlertTriangle size={17} color="#ef4444" /> Overdue CAPAs Requiring Escalation
                  </h3>
                  <p className="card-sub">{overdueData.length} corrective action(s) past target completion date</p>
                </div>
                <button className="btn btn-outline btn-sm" onClick={() => navigate('/capas')}>
                  View All <ArrowRight size={14} />
                </button>
              </div>
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>CAPA Title</th>
                      <th>Owner</th>
                      <th>Department</th>
                      <th>Due Date</th>
                      <th>Overdue By</th>
                      <th>Severity</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overdueData.slice(0, 6).map((c) => (
                      <tr key={c.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/capas/${c.id}`)}>
                        <td style={{ fontWeight: 600 }}>{c.title}</td>
                        <td style={{ color: 'var(--text-secondary)' }}>{c.employee_name}</td>
                        <td style={{ color: 'var(--text-muted)' }}>{c.department_name}</td>
                        <td className="tabular-nums" style={{ color: '#f87171' }}>
                          {new Date(c.due_date).toLocaleDateString()}
                        </td>
                        <td>
                          <span className="badge badge-critical tabular-nums">{c.days_overdue}d overdue</span>
                        </td>
                        <td>
                          <span className={`badge badge-${c.severity}`}>{c.severity}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {isEmployee && (
        <div className="card flex justify-between items-center" style={{ gap: 20 }}>
          <div>
            <h3 className="card-title" style={{ marginBottom: 4 }}>
              <Zap size={17} color="#60a5fa" /> Action Queue
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: 13.5 }}>
              Open &ldquo;My CAPAs&rdquo; to review required corrective actions, upload photographic evidence, and submit for manager approval.
            </p>
          </div>
          <button className="btn btn-primary" onClick={() => navigate('/my-capas')}>
            Open My CAPAs <ArrowRight size={15} />
          </button>
        </div>
      )}
    </div>
  )
}

function StatCard({ label, value, color, Icon }) {
  return (
    <div className={`stat-card ${color}`}>
      <div className={`stat-icon ${color}`}>
        <Icon size={21} strokeWidth={2.2} />
      </div>
      <div>
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  )
}
