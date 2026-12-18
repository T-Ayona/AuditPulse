import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  ArrowLeft,
  CheckCircle2,
  Sparkles,
  Repeat2,
  Zap,
  ArrowRight,
  Loader2,
  Lightbulb,
} from 'lucide-react'
import api from '../api/axios'
import { useAuthStore } from '../store/authStore'

export default function FindingDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const qc = useQueryClient()
  const [questions, setQuestions] = useState([])
  const [generatingQ, setGeneratingQ] = useState(false)
  const [checkingRec, setCheckingRec] = useState(false)
  const [recResult, setRecResult] = useState(null)

  const { data, isLoading } = useQuery({
    queryKey: ['finding', id],
    queryFn: () => api.get(`/findings/${id}`).then((r) => r.data.data),
  })

  const confirm = useMutation({
    mutationFn: () => api.patch(`/findings/${id}/confirm`),
    onSuccess: () => {
      toast.success('Finding confirmed!')
      qc.invalidateQueries(['finding', id])
    },
  })

  const generateQuestions = async () => {
    setGeneratingQ(true)
    try {
      const res = await api.post('/ai/suggest-questions', {
        finding_title: data.title,
        finding_description: data.description,
      })
      setQuestions(res.data.data.questions || [])
      toast.success('Investigation questions generated!')
    } catch (e) {
      toast.error('Could not generate questions')
    }
    setGeneratingQ(false)
  }

  const runRecurringCheck = async () => {
    setCheckingRec(true)
    try {
      const res = await api.post('/ai/recurring-check', { finding_id: id })
      setRecResult(res.data.data)
      if (res.data.data.is_recurring) {
        toast.success('Recurring pattern detected!')
        qc.invalidateQueries(['finding', id])
      } else {
        toast.success('No recurring matches found.')
      }
    } catch (e) {
      toast.error('Recurring check failed')
    }
    setCheckingRec(false)
  }

  if (isLoading) return <div className="skeleton" style={{ height: 320 }} />
  if (!data) return <div className="alert alert-danger">Finding not found</div>

  let parsedAI = null
  try {
    parsedAI = data.ai_raw_output ? JSON.parse(data.ai_raw_output) : null
  } catch (_) {}

  const displayQuestions =
    questions.length > 0 ? questions : parsedAI?.investigation_questions || []
  const isAuditor = ['auditor', 'admin'].includes(user?.role)

  return (
    <div className="fade-in" style={{ maxWidth: 880 }}>
      <button
        className="btn btn-ghost btn-sm"
        onClick={() => navigate('/findings')}
        style={{ marginBottom: 14, paddingLeft: 0 }}
      >
        <ArrowLeft size={15} /> Back to Findings
      </button>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="flex justify-between items-center flex-wrap gap-2" style={{ marginBottom: 16 }}>
          <div className="flex gap-2 flex-wrap">
            <span className={`badge badge-${data.severity}`}>{data.severity}</span>
            <span className={`badge badge-${data.status}`}>{data.status.replace('_', ' ')}</span>
            {data.source === 'ai_suggested' && (
              <span className="ai-badge"><Sparkles size={10} /> Gemini AI</span>
            )}
            {data.is_recurring && (
              <span className="badge badge-recurring"><Repeat2 size={11} /> Recurring</span>
            )}
          </div>
          <div className="flex gap-2">
            {['auditor', 'manager', 'admin'].includes(user?.role) && (
              <button className="btn btn-outline btn-sm" onClick={runRecurringCheck} disabled={checkingRec}>
                {checkingRec ? <Loader2 size={13} className="spin" /> : <Repeat2 size={14} />}
                Check Recurring
              </button>
            )}
            {isAuditor && !data.confirmed_by && (
              <button className="btn btn-success btn-sm" onClick={() => confirm.mutate()} disabled={confirm.isPending}>
                <CheckCircle2 size={14} /> Confirm Finding
              </button>
            )}
          </div>
        </div>

        <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 12, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
          {data.title}
        </h1>
        <p style={{ fontSize: 14.5, color: 'var(--text-secondary)', lineHeight: 1.7 }}>{data.description}</p>

        {parsedAI?.suggested_action && (
          <div
            style={{
              marginTop: 16,
              padding: '13px 16px',
              background: 'var(--accent-glow)',
              borderRadius: 10,
              borderLeft: '3px solid var(--accent)',
              fontSize: 13.5,
              color: 'var(--text-secondary)',
            }}
          >
            <div className="flex items-center gap-2" style={{ color: 'var(--accent-bright)', fontWeight: 700, fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>
              <Lightbulb size={14} /> AI Recommended Corrective Action
            </div>
            {parsedAI.suggested_action}
          </div>
        )}

        {recResult && (
          <div className={`alert ${recResult.is_recurring ? 'alert-warning' : 'alert-info'}`} style={{ marginTop: 16, marginBottom: 0 }}>
            <Repeat2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>{recResult.is_recurring ? 'Recurring Issue Detected' : 'Not Recurring'}</strong>
              {recResult.confidence && <span style={{ marginLeft: 8, opacity: 0.85 }}>(Confidence: {recResult.confidence})</span>}
              {recResult.reason && <div style={{ fontSize: 13, marginTop: 2 }}>{recResult.reason}</div>}
            </div>
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 14,
            marginTop: 20,
            padding: 16,
            background: 'var(--bg-input)',
            borderRadius: 12,
            border: '1px solid var(--border)',
          }}
        >
          <div>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.06em' }}>AUDIT</span>
            <p style={{ fontSize: 13.5, marginTop: 4, fontWeight: 600 }}>{data.audit_title}</p>
          </div>
          <div>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.06em' }}>DEPARTMENT</span>
            <p style={{ fontSize: 13.5, marginTop: 4, fontWeight: 600 }}>{data.department_name}</p>
          </div>
          <div>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.06em' }}>SOURCE</span>
            <p style={{ fontSize: 13.5, marginTop: 4, fontWeight: 600 }}>
              {data.source === 'ai_suggested' ? 'Gemini AI Scan' : 'Manual Entry'}
            </p>
          </div>
          {data.confirmed_by && (
            <div>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.06em' }}>CONFIRMED BY</span>
              <p style={{ fontSize: 13.5, marginTop: 4, fontWeight: 600, color: '#34d399' }}>
                {data.confirmed_by_name}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Investigation Questions */}
      <div className="ai-panel" style={{ marginBottom: 20 }}>
        <div className="ai-panel-header">
          <span className="flex items-center gap-2" style={{ fontSize: 15, fontWeight: 700 }}>
            <Sparkles size={16} color="#22d3ee" /> AI Root-Cause Investigation Questions
          </span>
          <button className="btn btn-ai btn-sm" onClick={generateQuestions} disabled={generatingQ}>
            {generatingQ ? <Loader2 size={13} className="spin" /> : <Sparkles size={13} />}
            {generatingQ ? 'Generating...' : displayQuestions.length > 0 ? 'Regenerate' : 'Generate Questions'}
          </button>
        </div>
        {displayQuestions.length > 0 ? (
          <ol style={{ paddingLeft: 20, display: 'grid', gap: 9 }}>
            {displayQuestions.map((q, i) => (
              <li key={i} style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>{q}</li>
            ))}
          </ol>
        ) : (
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            Click &ldquo;Generate Questions&rdquo; to have Gemini AI build 5-Why and root-cause investigation prompts.
          </p>
        )}
      </div>

      {/* Linked CAPA */}
      {data.capa && (
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 12 }}>
            <Zap size={16} color="#a78bfa" /> Linked CAPA
          </h3>
          <div className="flex justify-between items-center flex-wrap gap-3">
            <div>
              <p style={{ fontWeight: 700 }}>{data.capa.title}</p>
              <div className="flex gap-2 mt-2">
                <span className={`badge badge-${data.capa.severity}`}>{data.capa.severity}</span>
                <span className={`badge badge-${data.capa.status}`}>{data.capa.status.replace('_', ' ')}</span>
              </div>
            </div>
            <button className="btn btn-outline btn-sm" onClick={() => navigate(`/capas/${data.capa.id}`)}>
              View CAPA <ArrowRight size={13} />
            </button>
          </div>
        </div>
      )}

      {/* Create CAPA CTA */}
      {!data.capa && data.confirmed_by && ['manager', 'admin'].includes(user?.role) && (
        <div className="card" style={{ border: '1px dashed rgba(59,130,246,0.45)', background: 'rgba(59,130,246,0.06)' }}>
          <div className="flex justify-between items-center flex-wrap gap-3">
            <div>
              <p style={{ fontSize: 15, fontWeight: 700 }}>Ready to assign a corrective action?</p>
              <p className="text-muted text-sm">This finding is confirmed and ready for CAPA tracking.</p>
            </div>
            <button className="btn btn-primary" onClick={() => navigate(`/capas/new?finding_id=${id}`)}>
              <Zap size={15} /> Create CAPA
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
