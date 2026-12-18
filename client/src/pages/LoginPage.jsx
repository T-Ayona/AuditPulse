import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  ShieldCheck,
  Sparkles,
  FileCheck2,
  BarChart3,
  Mail,
  Lock,
  ArrowRight,
  AlertCircle,
  Loader2,
  UserCog,
  SearchCheck,
  Briefcase,
  HardHat,
} from 'lucide-react'
import api from '../api/axios'
import { useAuthStore } from '../store/authStore'
import ThemeToggle from '../components/ThemeToggle'

const DEMO_USERS = [
  { label: 'Admin', role: 'Full access', email: 'admin@company.com', Icon: UserCog, color: '#60a5fa' },
  { label: 'Auditor', role: 'Scan & report', email: 'sarah@company.com', Icon: SearchCheck, color: '#22d3ee' },
  { label: 'Manager', role: 'Approve CAPAs', email: 'patricia@company.com', Icon: Briefcase, color: '#a78bfa' },
  { label: 'Employee', role: 'Submit evidence', email: 'tom@company.com', Icon: HardHat, color: '#34d399' },
]

export default function LoginPage() {
  const navigate = useNavigate()
  const setAuth = useAuthStore((s) => s.setAuth)
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')

  const login = useMutation({
    mutationFn: (data) => api.post('/auth/login', data),
    onSuccess: (res) => {
      const { token, user } = res.data.data
      setAuth(token, user)
      toast.success(`Welcome back, ${user.name}!`)
      navigate('/dashboard')
    },
    onError: (err) => {
      setError(err.response?.data?.error?.message || 'Login failed. Please try again.')
    },
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')
    if (!form.email || !form.password) {
      setError('Email and password are required')
      return
    }
    login.mutate(form)
  }

  return (
    <div className="login-shell">
      {/* Left Hero Visual Pane */}
      <section className="login-visual-pane">
        <img
          src="/images/login-hero.jpg"
          alt="Engineering Audit Control Room"
          className="login-visual-img"
        />
        <div className="login-visual-overlay" />

        <div className="login-visual-top flex items-center gap-3">
          <div className="brand-mark">
            <ShieldCheck size={22} strokeWidth={2.3} />
          </div>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#fff', letterSpacing: '-0.02em' }}>AuditPulse</div>
            <div style={{ fontSize: 11.5, color: '#94a3b8' }}>Engineering Compliance &amp; CAPA</div>
          </div>
        </div>

        <div className="login-visual-bottom">
          <div className="hero-eyebrow">
            <Sparkles size={12} /> Powered by Gemini 2.5 Flash
          </div>
          <h2>Precision auditing for modern engineering teams.</h2>
          <p>
            Upload PDFs, Word docs, spreadsheets, or inspection photos. Automatically extract findings,
            detect recurring non-conformances, assign CAPAs, and export executive-ready reports.
          </p>

          <div className="login-feature-grid">
            <div className="login-feature-pill">
              <Sparkles size={16} color="#22d3ee" />
              <strong>AI Doc Scanner</strong>
              <span>PDF, DOCX, XLSX &amp; Vision</span>
            </div>
            <div className="login-feature-pill">
              <FileCheck2 size={16} color="#60a5fa" />
              <strong>CAPA Lifecycle</strong>
              <span>Evidence &amp; approvals</span>
            </div>
            <div className="login-feature-pill">
              <BarChart3 size={16} color="#34d399" />
              <strong>Exec Reports</strong>
              <span>One-click PDF &amp; Excel</span>
            </div>
          </div>
        </div>
      </section>

      {/* Right Sign-In Form Pane */}
      <section className="login-form-pane">
        <div style={{ position: 'absolute', top: 22, right: 24, zIndex: 5 }}>
          <ThemeToggle showLabel />
        </div>
        <div className="login-card slide-up">
          <div style={{ marginBottom: 26 }}>
            <div className="flex items-center gap-2" style={{ marginBottom: 10 }}>
              <ShieldCheck size={20} color="#3b82f6" />
              <span style={{ fontSize: 12, fontWeight: 700, color: '#3b82f6', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Secure Portal
              </span>
            </div>
            <h1 style={{ fontSize: 25, fontWeight: 800, letterSpacing: '-0.025em', color: 'var(--text-primary)' }}>
              Sign in to AuditPulse
            </h1>
            <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 4 }}>
              Enter your organisation credentials to continue
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="email-input">Work Email</label>
              <div className="input-with-icon">
                <Mail size={16} className="input-icon" />
                <input
                  id="email-input"
                  type="email"
                  className="form-input"
                  placeholder="name@company.com"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="password-input">Password</label>
              <div className="input-with-icon">
                <Lock size={16} className="input-icon" />
                <input
                  id="password-input"
                  type="password"
                  className="form-input"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  autoComplete="current-password"
                />
              </div>
            </div>

            {error && (
              <div className="alert alert-danger" style={{ marginBottom: 16 }}>
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{error}</span>
              </div>
            )}

            <button
              id="login-btn"
              type="submit"
              className="btn btn-primary w-full btn-lg"
              disabled={login.isPending}
            >
              {login.isPending ? (
                <>
                  <Loader2 size={18} className="spin" /> Signing in...
                </>
              ) : (
                <>
                  Sign In <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          <div className="demo-accounts-box">
            <div className="flex justify-between items-center" style={{ marginBottom: 10 }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                Quick Fill Demo Accounts
              </span>
              <span className="mono" style={{ fontSize: 11, color: '#60a5fa' }}>Password123</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {DEMO_USERS.map(({ label, role, email, Icon, color }) => (
                <button
                  key={email}
                  type="button"
                  className="demo-account-btn"
                  onClick={() => setForm({ email, password: 'Password123' })}
                >
                  <div className="flex items-center gap-2" style={{ fontSize: 12.5, fontWeight: 700 }}>
                    <Icon size={14} color={color} />
                    {label}
                  </div>
                  <span style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 2 }}>{role}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
