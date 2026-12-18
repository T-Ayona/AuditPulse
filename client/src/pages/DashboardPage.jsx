import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { formatDistanceToNow } from 'date-fns'
import {
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import {
  ClipboardCheck,
  CheckCircle2,
  Clock,
  Zap,
  Calendar,
  BarChart3,
  PieChart as PieIcon,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  SearchCheck,
  FileCheck2,
} from 'lucide-react'
import api from '../api/axios'
import { useAuthStore } from '../store/authStore'
import { useThemeStore } from '../store/themeStore'

const SEV_ORDER = ['critical', 'major', 'minor', 'observation']
const SEV_LABELS = {
  critical: 'Critical',
  major: 'Major',
  minor: 'Minor',
  observation: 'Observations',
}
const SEV_COLORS = {
  critical: '#fb7185',
  major: '#f59e0b',
  minor: '#34d399',
  observation: '#fcd34d',
}

const SPARK_PATHS = {
  blue: 'M0,22 C18,18 32,12 52,15 C72,18 88,6 110,9 C126,11 142,4 160,6',
  green: 'M0,20 C22,22 36,10 56,14 C76,18 96,7 116,10 C134,12 146,5 160,7',
  cyan: 'M0,18 C24,14 42,20 64,13 C86,7 104,16 124,10 C140,6 150,9 160,5',
  purple: 'M0,21 C20,17 38,19 58,11 C78,4 96,14 118,8 C136,4 148,10 160,6',
}

const CustomTooltip = ({ active, payload, label, isLight }) => {
  if (!active || !payload?.length) return null
  return (
    <div
      style={{
        background: isLight ? '#ffffff' : 'rgba(10, 24, 58, 0.94)',
        border: isLight ? '1px solid #e2e8f0' : '1px solid rgba(125, 175, 255, 0.28)',
        borderRadius: 10,
        padding: '10px 14px',
        fontSize: 12.5,
        backdropFilter: 'blur(12px)',
        boxShadow: isLight ? '0 8px 24px rgba(15,23,42,0.12)' : '0 8px 24px rgba(0,0,0,0.45)',
      }}
    >
      {label && <p style={{ color: isLight ? '#475569' : '#93c5fd', marginBottom: 4, fontWeight: 600 }}>{label}</p>}
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color || (isLight ? '#0f172a' : '#f8fafc'), fontWeight: 600 }}>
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
  const navigate = useNavigate()
  const [period, setPeriod] = useState('30d')

  const isEmployee = user?.role === 'employee'
  const gridStroke = isLight ? 'rgba(15,23,42,0.07)' : 'rgba(255,205,175,0.08)'
  const tickFill = isLight ? '#475569' : '#9e9399'

  const { data: stats } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => api.get('/dashboard/stats').then((r) => r.data.data),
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
  const { data: recentFindings } = useQuery({
    queryKey: ['dashboard-recent-findings'],
    queryFn: () => api.get('/findings').then((r) => r.data.data),
    enabled: !isEmployee,
  })
  const { data: recentCapas } = useQuery({
    queryKey: ['dashboard-recent-capas'],
    queryFn: () => api.get('/capas').then((r) => r.data.data),
    enabled: !isEmployee,
  })

  // Build normalized severity counts for Donut + Legend
  const sevMap = {}
  ;(severity || []).forEach((s) => {
    sevMap[s.severity] = Number(s.count || 0)
  })
  const donutData = SEV_ORDER.map((sev) => ({
    severity: sev,
    label: SEV_LABELS[sev],
    count: sevMap[sev] || 0,
    color: SEV_COLORS[sev],
  }))
  const totalSeverity = donutData.reduce((acc, d) => acc + d.count, 0)
  const pieDisplayData =
    totalSeverity > 0
      ? donutData.filter((d) => d.count > 0)
      : [{ severity: 'empty', label: 'No Findings', count: 1, color: isLight ? '#e2e8f0' : 'rgba(125,175,255,0.18)' }]

  // Build unified Recent Activity timeline from live findings & CAPAs
  const activityItems = [
    ...(recentFindings || []).slice(0, 3).map((f) => ({
      id: `f-${f.id}`,
      kind: 'finding',
      title: f.confirmed_by ? 'Finding confirmed' : 'New finding reported',
      subtitle: f.title,
      time: f.created_at,
      color: 'blue',
      Icon: ClipboardCheck,
      to: `/findings/${f.id}`,
    })),
    ...(recentCapas || []).slice(0, 3).map((c) => ({
      id: `c-${c.id}`,
      kind: 'capa',
      title: c.status === 'closed' ? 'CAPA closed' : 'CAPA assigned',
      subtitle: c.title,
      time: c.created_at,
      color: c.status === 'closed' ? 'green' : 'cyan',
      Icon: FileCheck2,
      to: `/capas/${c.id}`,
    })),
  ]
    .sort((a, b) => new Date(b.time) - new Date(a.time))
    .slice(0, 4)

  const chartSeries = (auditsTime || []).length > 0 ? auditsTime : [{ month: 'Current', count: Number(stats?.total_audits || 0) }]

  return (
    <div className="fade-in">
      {/* Greeting Header */}
      <div className="dash-greeting-row">
        <div>
          <h1 className="dash-greeting-title">
            Welcome back, {user?.name || 'User'}!
          </h1>
          <p className="dash-greeting-sub">
            Here&apos;s what&apos;s happening with your audit platform today.
          </p>
        </div>

        <button
          type="button"
          className="dash-period-pill"
          onClick={() => setPeriod((p) => (p === '30d' ? '12m' : '30d'))}
          title="Toggle timeframe"
        >
          <Calendar size={15} color="#fcd38d" />
          <span>{period === '30d' ? 'Last 30 Days' : 'Last 12 Months'}</span>
        </button>
      </div>

      {/* 4 Glass KPI Cards */}
      {isEmployee ? (
        <div className="stats-grid">
          <GlassStatCard label="Open CAPAs" value={stats?.my_open_capas ?? 0} trend="Active" trendTone="neutral" color="blue" Icon={Zap} onClick={() => navigate('/my-capas')} />
          <GlassStatCard label="Overdue CAPAs" value={stats?.my_overdue_capas ?? 0} trend={Number(stats?.my_overdue_capas) > 0 ? 'Urgent' : 'On Track'} trendTone={Number(stats?.my_overdue_capas) > 0 ? 'warn' : 'up'} color="cyan" Icon={Clock} onClick={() => navigate('/my-capas')} />
          <GlassStatCard label="Pending Review" value={stats?.my_pending_capas ?? 0} trend="In Review" trendTone="neutral" color="purple" Icon={SearchCheck} onClick={() => navigate('/my-capas')} />
          <GlassStatCard label="Completed" value={stats?.my_closed_capas ?? 0} trend="Closed" trendTone="up" color="green" Icon={CheckCircle2} onClick={() => navigate('/my-capas')} />
        </div>
      ) : (
        <div className="stats-grid">
          <GlassStatCard
            label="Total Audits"
            value={stats?.total_audits ?? 0}
            trend="Active"
            trendTone="up"
            color="blue"
            Icon={ClipboardCheck}
            onClick={() => navigate('/audits')}
          />
          <GlassStatCard
            label="Open Findings"
            value={stats?.open_findings ?? 0}
            trend={`${stats?.critical_findings ?? 0} Critical`}
            trendTone={Number(stats?.critical_findings) > 0 ? 'warn' : 'up'}
            color="green"
            Icon={CheckCircle2}
            onClick={() => navigate('/findings')}
          />
          <GlassStatCard
            label="Overdue CAPAs"
            value={stats?.overdue_capas ?? 0}
            trend={Number(stats?.overdue_capas) > 0 ? 'Action Due' : '0%'}
            trendTone={Number(stats?.overdue_capas) > 0 ? 'warn' : 'neutral'}
            color="cyan"
            Icon={Clock}
            onClick={() => navigate('/capas')}
          />
          <GlassStatCard
            label="Open CAPAs"
            value={stats?.open_capas ?? 0}
            trend={`${stats?.closed_this_month ?? 0} Closed`}
            trendTone="up"
            color="purple"
            Icon={Zap}
            onClick={() => navigate('/capas')}
          />
        </div>
      )}

      {!isEmployee && (
        <>
          {/* Main Charts Row */}
          <div className="dash-charts-grid">
            {/* Audit Overview Area Chart */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  <BarChart3 size={17} color="#fcd38d" /> Audit Overview
                </h3>
                <span className="badge badge-open" style={{ textTransform: 'none', fontSize: 11 }}>
                  {period === '30d' ? 'This Period' : '12 Months'}
                </span>
              </div>
              <ResponsiveContainer width="100%" height={225}>
                <AreaChart data={chartSeries} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="glassAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#fcd34d" stopOpacity={0.36} />
                      <stop offset="65%" stopColor="#fb7185" stopOpacity={0.14} />
                      <stop offset="100%" stopColor="#fb7185" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: tickFill, fontSize: 11.5 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: tickFill, fontSize: 11.5 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip isLight={isLight} />} />
                  <Area
                    type="monotone"
                    dataKey="count"
                    name="Audits"
                    stroke="#fcd34d"
                    strokeWidth={3}
                    fill="url(#glassAreaGrad)"
                    dot={{ r: 4.5, fill: '#fff7ed', stroke: '#fcd34d', strokeWidth: 2.5 }}
                    activeDot={{ r: 6.5, fill: '#ffffff', stroke: '#fb7185', strokeWidth: 3 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Severity Distribution Donut */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  <PieIcon size={17} color="#fb7185" /> Severity Distribution
                </h3>
              </div>
              <div className="donut-layout">
                <div className="donut-wrap">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieDisplayData}
                        dataKey="count"
                        nameKey="label"
                        cx="50%"
                        cy="50%"
                        innerRadius={56}
                        outerRadius={80}
                        paddingAngle={totalSeverity > 0 ? 3 : 0}
                        stroke="none"
                      >
                        {pieDisplayData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Pie>
                      {totalSeverity > 0 && <Tooltip content={<CustomTooltip isLight={isLight} />} />}
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="donut-center">
                    <span className="donut-center-val tabular-nums">{totalSeverity}</span>
                    <span className="donut-center-lbl">Total</span>
                  </div>
                </div>

                <div className="severity-legend-list">
                  {donutData.map((d) => (
                    <div key={d.severity} className="severity-legend-row">
                      <span className="flex items-center gap-2" style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
                        <span style={{ width: 10, height: 10, borderRadius: '50%', background: d.color, display: 'inline-block', boxShadow: `0 0 8px ${d.color}88` }} />
                        {d.label}
                      </span>
                      <strong className="tabular-nums" style={{ color: 'var(--text-primary)' }}>{d.count}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Row: Recent Activity + Trust CTA Card */}
          <div className="dash-bottom-grid">
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  <Zap size={17} color="#60a5fa" /> Recent Activity
                </h3>
                <button className="btn btn-ghost btn-sm" style={{ color: 'var(--accent-bright)' }} onClick={() => navigate('/findings')}>
                  View All <ArrowRight size={14} />
                </button>
              </div>

              {activityItems.length === 0 ? (
                <p className="text-muted text-sm">No recent audit activity yet.</p>
              ) : (
                <div className="timeline">
                  {activityItems.map((item) => {
                    const IconComp = item.Icon
                    return (
                      <div key={item.id} className="timeline-item" onClick={() => navigate(item.to)}>
                        <div className={`timeline-node ${item.color}`}>
                          <IconComp size={15} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)' }}>{item.title}</div>
                          <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }} className="truncate">
                            {item.subtitle}
                          </div>
                        </div>
                        <span style={{ fontSize: 11.5, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {item.time ? formatDistanceToNow(new Date(item.time), { addSuffix: true }) : ''}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="trust-card">
              <div className="trust-shield-orb">
                <ShieldCheck size={58} strokeWidth={1.9} />
              </div>
              <div>
                <h3 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.2, letterSpacing: '-0.02em' }}>
                  Ensure Compliance<br />Build Trust
                </h3>
                <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginTop: 8, marginBottom: 16, lineHeight: 1.55 }}>
                  Scan engineering documents, manage CAPAs, and export audit-ready PDF &amp; Excel reports effortlessly.
                </p>
                <div className="flex gap-2 flex-wrap">
                  <button className="btn btn-primary" onClick={() => navigate('/audits')}>
                    Explore Audits <ArrowRight size={15} />
                  </button>
                  {['auditor', 'admin'].includes(user?.role) && (
                    <button className="btn btn-outline" onClick={() => navigate('/audits/new')}>
                      + New Audit
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Overdue CAPAs Table */}
          {overdueData?.length > 0 && (
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title" style={{ color: 'var(--danger)' }}>
                    <AlertTriangle size={17} color="#ef4444" /> Overdue CAPAs Requiring Action
                  </h3>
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
                    {overdueData.slice(0, 5).map((c) => (
                      <tr key={c.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/capas/${c.id}`)}>
                        <td style={{ fontWeight: 600 }}>{c.title}</td>
                        <td style={{ color: 'var(--text-secondary)' }}>{c.employee_name}</td>
                        <td style={{ color: 'var(--text-muted)' }}>{c.department_name}</td>
                        <td className="tabular-nums" style={{ color: 'var(--danger)' }}>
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
              Open &ldquo;My CAPAs&rdquo; to review required corrective actions, upload evidence, and submit for approval.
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

function GlassStatCard({ label, value, trend, trendTone, color, Icon, onClick }) {
  const strokeMap = {
    blue: '#fcd34d',
    green: '#fb7185',
    cyan: '#f59e0b',
    purple: '#a78bfa',
  }
  const strokeColor = strokeMap[color] || '#fcd34d'

  return (
    <div className={`stat-card ${color}`} style={{ cursor: onClick ? 'pointer' : 'default' }} onClick={onClick}>
      <div className="stat-card-top">
        <div className="stat-card-main">
          <div className={`stat-icon ${color}`}>
            <Icon size={21} strokeWidth={2.2} />
          </div>
          <div>
            <div className="stat-value">{value}</div>
            <div className="stat-label">{label}</div>
          </div>
        </div>
        {trend && <span className={`stat-trend ${trendTone}`}>{trend}</span>}
      </div>

      <svg className="stat-sparkline" viewBox="0 0 160 28" preserveAspectRatio="none" width="100%" height="26">
        <path
          d={SPARK_PATHS[color] || SPARK_PATHS.blue}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    </div>
  )
}
