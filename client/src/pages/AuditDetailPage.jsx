import { useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useDropzone } from 'react-dropzone'
import toast from 'react-hot-toast'
import {
  ArrowLeft,
  CheckCircle2,
  FileDown,
  FileSpreadsheet,
  Sparkles,
  UploadCloud,
  FileText,
  Image as ImageIcon,
  Sheet,
  Trash2,
  RefreshCw,
  Plus,
  SearchCheck,
  ClipboardList,
  FolderOpen,
  ListChecks,
  Loader2,
  X,
  Eye,
  AlertTriangle,
  Repeat2,
  ArrowRight,
  Zap,
  Mail,
  Send,
  MessageSquare,
} from 'lucide-react'
import api from '../api/axios'
import { useAuthStore } from '../store/authStore'
import { downloadFile } from '../utils/download'

function getDocMeta(doc) {
  const t = (doc.file_type || '').toLowerCase()
  const n = (doc.file_name || '').toLowerCase()
  if (t.includes('pdf') || n.endsWith('.pdf')) return { cls: 'pdf', Icon: FileText, label: 'PDF' }
  if (t.includes('image') || /\.(png|jpe?g|webp)$/.test(n)) return { cls: 'image', Icon: ImageIcon, label: 'Image' }
  if (t.includes('sheet') || t.includes('excel') || t.includes('csv') || /\.(xlsx?|csv)$/.test(n))
    return { cls: 'sheet', Icon: Sheet, label: 'Sheet' }
  return { cls: 'doc', Icon: FileText, label: 'Document' }
}

export default function AuditDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const qc = useQueryClient()

  const [tab, setTab] = useState('overview')
  const [analyzing, setAnalyzing] = useState(false)
  const [scanningDocId, setScanningDocId] = useState(null)
  const [aiSummary, setAiSummary] = useState('')
  const [summarizing, setSummarizing] = useState(false)
  const [lastScanReport, setLastScanReport] = useState(null)
  const [uploadingFile, setUploadingFile] = useState(false)
  const [exporting, setExporting] = useState('')
  const [findingModal, setFindingModal] = useState(false)
  const [newFinding, setNewFinding] = useState({ title: '', description: '', severity: 'major' })
  const [previewDoc, setPreviewDoc] = useState(null)

  // Document Q&A state
  const [qaQuestion, setQaQuestion] = useState('')
  const [qaHistory, setQaHistory] = useState([])
  const [askingQa, setAskingQa] = useState(false)

  // Email Composer state
  const [emailModal, setEmailModal] = useState(false)
  const [emailForm, setEmailForm] = useState({ to: '', subject: '', body: '' })
  const [draftingEmail, setDraftingEmail] = useState(false)
  const [sendingEmail, setSendingEmail] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['audit', id],
    queryFn: () => api.get(`/audits/${id}`).then((r) => r.data.data),
  })

  const complete = useMutation({
    mutationFn: () => api.patch(`/audits/${id}/complete`),
    onSuccess: () => {
      toast.success('Audit marked as complete!')
      qc.invalidateQueries(['audit', id])
    },
    onError: (e) => toast.error(e.response?.data?.error?.message || 'Failed to complete audit'),
  })

  const confirmFinding = useMutation({
    mutationFn: (fid) => api.patch(`/findings/${fid}/confirm`),
    onSuccess: () => {
      toast.success('Finding confirmed!')
      qc.invalidateQueries(['audit', id])
    },
    onError: (e) => toast.error(e.response?.data?.error?.message || 'Failed'),
  })

  const deleteFinding = useMutation({
    mutationFn: (fid) => api.delete(`/findings/${fid}`),
    onSuccess: () => {
      toast.success('Finding removed')
      qc.invalidateQueries(['audit', id])
    },
    onError: (e) => toast.error(e.response?.data?.error?.message || 'Failed'),
  })

  const addFinding = useMutation({
    mutationFn: (payload) => api.post('/findings', { ...payload, audit_id: id }),
    onSuccess: () => {
      toast.success('Manual finding added!')
      setFindingModal(false)
      setNewFinding({ title: '', description: '', severity: 'major' })
      qc.invalidateQueries(['audit', id])
    },
    onError: (e) => toast.error(e.response?.data?.error?.message || 'Failed to add finding'),
  })

  const deleteDoc = useMutation({
    mutationFn: (docId) => api.delete(`/audits/${id}/documents/${docId}`),
    onSuccess: () => {
      toast.success('Document removed')
      qc.invalidateQueries(['audit', id])
    },
  })

  const onDrop = useCallback(
    async (accepted) => {
      if (!accepted.length) return
      setUploadingFile(true)
      let ok = 0
      for (const file of accepted) {
        const fd = new FormData()
        fd.append('file', file)
        try {
          await api.post(`/audits/${id}/documents`, fd, {
            headers: { 'Content-Type': 'multipart/form-data' },
          })
          ok++
        } catch (e) {
          toast.error(`Failed to upload ${file.name}: ${e.response?.data?.error?.message || 'Error'}`)
        }
      }
      if (ok > 0) toast.success(`${ok} document(s) uploaded & ready to scan`)
      setUploadingFile(false)
      qc.invalidateQueries(['audit', id])
    },
    [id, qc]
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, multiple: true })

  const handleAnalyze = async ({ force = false, document_id = null } = {}) => {
    setAnalyzing(true)
    setScanningDocId(document_id || 'all')
    try {
      const res = await api.post(`/audits/${id}/analyze`, { force, document_id })
      const payload = res.data.data
      setLastScanReport(payload)
      const count = payload.findings_created || 0
      toast.success(
        `Scanned ${payload.documents_scanned} document(s) — extracted ${count} finding(s)!`
      )
      if (payload.errors?.length) {
        toast.error(`${payload.errors.length} file(s) had warnings`)
      }
      qc.invalidateQueries(['audit', id])
      if (count > 0) setTab('findings')
    } catch (e) {
      toast.error(e.response?.data?.error?.message || 'AI scan failed')
    }
    setAnalyzing(false)
    setScanningDocId(null)
  }

  const handleGenerateSummary = async () => {
    setSummarizing(true)
    try {
      const res = await api.post('/ai/summarize-audit', { audit_id: id })
      setAiSummary(res.data.data.summary)
      toast.success('Executive summary generated!')
    } catch (e) {
      toast.error('Failed to generate summary')
    }
    setSummarizing(false)
  }

  const handleExport = async (type) => {
    setExporting(type)
    try {
      if (type === 'pdf') {
        await downloadFile(`/export/audits/${id}/pdf`, `audit-report-${id.slice(0, 8)}.pdf`)
        toast.success('PDF Audit Report downloaded!')
      } else if (type === 'docx') {
        await downloadFile(`/export/audits/${id}/docx`, `audit-report-${id.slice(0, 8)}.docx`)
        toast.success('Word (.docx) Audit Report downloaded!')
      } else {
        await downloadFile(`/export/audits/${id}/xlsx`, `audit-report-${id.slice(0, 8)}.xlsx`)
        toast.success('Excel Audit Workbook downloaded!')
      }
    } catch (e) {
      toast.error(`Failed to export ${type.toUpperCase()} report`)
    }
    setExporting('')
  }

  const handleAskDocument = async (e) => {
    e.preventDefault()
    const q = qaQuestion.trim()
    if (!q) return
    setAskingQa(true)
    try {
      const res = await api.post(`/audits/${id}/ask`, { question: q })
      setQaHistory((prev) => [
        {
          question: q,
          answer: res.data.data.answer,
          docs: res.data.data.documents_referenced || [],
        },
        ...prev,
      ])
      setQaQuestion('')
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to get AI answer')
    }
    setAskingQa(false)
  }

  const handleDraftEmail = async () => {
    setDraftingEmail(true)
    try {
      const res = await api.post(`/audits/${id}/draft-email`, { tone: 'formal' })
      setEmailForm((prev) => ({
        ...prev,
        subject: res.data.data.subject,
        body: res.data.data.body,
      }))
      toast.success(
        res.data.data.source === 'gemini_ai'
          ? 'AI drafted email from audit findings!'
          : 'Structured email draft generated!'
      )
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to draft email')
    }
    setDraftingEmail(false)
  }

  const handleSendEmail = async (e) => {
    e.preventDefault()
    if (!emailForm.to.trim() || !emailForm.subject.trim() || !emailForm.body.trim()) {
      toast.error('Please fill in recipient, subject, and message')
      return
    }
    setSendingEmail(true)
    try {
      await api.post(`/audits/${id}/send-email`, emailForm)
      toast.success(`Email sent to ${emailForm.to}!`)
      setEmailModal(false)
      setEmailForm({ to: '', subject: '', body: '' })
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to send email')
    }
    setSendingEmail(false)
  }

  if (isLoading) {
    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <div className="skeleton" style={{ height: 110 }} />
        <div className="skeleton" style={{ height: 280 }} />
      </div>
    )
  }
  if (!data) return <div className="alert alert-danger">Audit not found</div>

  const isAuditor = user?.role === 'auditor' || user?.role === 'admin'
  const findings = data.findings || []
  const docs = data.documents || []
  const confirmedCount = findings.filter((f) => f.confirmed_by).length
  const unanalyzedCount = docs.filter((d) => !d.gemini_analyzed).length
  const criticalCount = findings.filter((f) => f.severity === 'critical').length
  const majorCount = findings.filter((f) => f.severity === 'major').length
  const minorCount = findings.filter((f) => f.severity === 'minor').length
  const obsCount = findings.filter((f) => f.severity === 'observation').length

  return (
    <div className="fade-in">
      {/* Header */}
      <div className="page-header">
        <div>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => navigate('/audits')}
            style={{ marginBottom: 8, paddingLeft: 0 }}
          >
            <ArrowLeft size={15} /> Back to Audits
          </button>
          <h1 className="page-header-title">{data.title}</h1>
          <div className="flex gap-2 items-center flex-wrap mt-2">
            <span className={`badge badge-${data.status}`}>{data.status.replace('_', ' ')}</span>
            <span className="text-muted text-sm">
              {data.department_name} · Lead: {data.auditor_name} ·{' '}
              {new Date(data.audit_date).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              })}
            </span>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap">
          {isAuditor && data.status !== 'completed' && data.status !== 'closed' && (
            <button
              className="btn btn-success btn-sm"
              onClick={() => complete.mutate()}
              disabled={complete.isPending}
            >
              <CheckCircle2 size={15} /> Complete Audit
            </button>
          )}
          <button
            className="btn btn-outline btn-sm"
            onClick={() => handleExport('pdf')}
            disabled={exporting === 'pdf'}
          >
            {exporting === 'pdf' ? <Loader2 size={14} className="spin" /> : <FileDown size={15} />}
            PDF
          </button>
          <button
            className="btn btn-outline btn-sm"
            onClick={() => handleExport('docx')}
            disabled={exporting === 'docx'}
          >
            {exporting === 'docx' ? <Loader2 size={14} className="spin" /> : <FileText size={15} />}
            DOCX
          </button>
          <button
            className="btn btn-outline btn-sm"
            onClick={() => handleExport('xlsx')}
            disabled={exporting === 'xlsx'}
          >
            {exporting === 'xlsx' ? <Loader2 size={14} className="spin" /> : <FileSpreadsheet size={15} />}
            XLSX
          </button>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => {
              setEmailModal(true)
              if (!emailForm.subject) handleDraftEmail()
            }}
          >
            <Mail size={15} /> Send Email
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        {[
          { key: 'overview', label: 'Overview', Icon: ClipboardList },
          { key: 'documents', label: 'Documents & AI Scan', Icon: FolderOpen, count: docs.length },
          { key: 'findings', label: 'Findings', Icon: SearchCheck, count: findings.length },
          { key: 'checklist', label: 'Checklist', Icon: ListChecks },
        ].map(({ key, label, Icon, count }) => (
          <button
            key={key}
            className={`tab-btn${tab === key ? ' active' : ''}`}
            onClick={() => setTab(key)}
          >
            <Icon size={15} />
            {label}
            {typeof count === 'number' && count > 0 && (
              <span
                className="tabular-nums"
                style={{
                  background: tab === key ? 'rgba(59,130,246,0.35)' : 'rgba(148,163,184,0.16)',
                  color: '#fff',
                  borderRadius: 99,
                  padding: '1px 7px',
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                {count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {tab === 'overview' && (
        <div style={{ display: 'grid', gap: 20 }}>
          <div className="stats-grid" style={{ marginBottom: 0 }}>
            <div className="stat-card blue">
              <div className="stat-icon blue"><SearchCheck size={20} /></div>
              <div>
                <div className="stat-value">{findings.length}</div>
                <div className="stat-label">Total Findings</div>
              </div>
            </div>
            <div className="stat-card green">
              <div className="stat-icon green"><CheckCircle2 size={20} /></div>
              <div>
                <div className="stat-value">{confirmedCount}</div>
                <div className="stat-label">Confirmed</div>
              </div>
            </div>
            <div className="stat-card purple">
              <div className="stat-icon purple"><FolderOpen size={20} /></div>
              <div>
                <div className="stat-value">{docs.length}</div>
                <div className="stat-label">Uploaded Docs</div>
              </div>
            </div>
            <div className="stat-card orange">
              <div className="stat-icon orange"><Zap size={20} /></div>
              <div>
                <div className="stat-value">{findings.filter((f) => f.status === 'capa_created').length}</div>
                <div className="stat-label">CAPAs Created</div>
              </div>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <h3 className="card-title" style={{ marginBottom: 14 }}>Audit Record Metadata</h3>
              {[
                ['Report ID', data.id.slice(0, 8).toUpperCase(), true],
                ['Lead Auditor', data.auditor_name],
                ['Department', data.department_name],
                ['Audit Date', new Date(data.audit_date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })],
                ['Checklist Template', data.template_name || 'Standard Engineering Audit'],
                ['Status', data.status.replace('_', ' ')],
              ].map(([k, v, isMono]) => (
                <div
                  key={k}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '11px 0',
                    borderBottom: '1px solid var(--border)',
                    fontSize: 13.5,
                  }}
                >
                  <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>{k}</span>
                  <span
                    className={isMono ? 'mono' : ''}
                    style={{
                      color: 'var(--text-primary)',
                      fontWeight: 600,
                      textTransform: k === 'Status' ? 'capitalize' : 'none',
                    }}
                  >
                    {v}
                  </span>
                </div>
              ))}
              {data.notes && (
                <div style={{ marginTop: 14, padding: 14, background: 'var(--bg-input)', borderRadius: 10, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  {data.notes}
                </div>
              )}
            </div>

            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <h3 className="card-title" style={{ marginBottom: 12 }}>Severity Distribution</h3>
                {findings.length === 0 ? (
                  <p className="text-muted text-sm">No findings recorded yet. Scan a document to populate.</p>
                ) : (
                  <>
                    <div style={{ display: 'flex', height: 14, borderRadius: 99, overflow: 'hidden', gap: 2, marginBottom: 12 }}>
                      {criticalCount > 0 && <div style={{ flex: criticalCount, background: '#ef4444' }} />}
                      {majorCount > 0 && <div style={{ flex: majorCount, background: '#f97316' }} />}
                      {minorCount > 0 && <div style={{ flex: minorCount, background: '#eab308' }} />}
                      {obsCount > 0 && <div style={{ flex: obsCount, background: '#3b82f6' }} />}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      {[
                        ['Critical', criticalCount, '#f87171'],
                        ['Major', majorCount, '#fb923c'],
                        ['Minor', minorCount, '#fde047'],
                        ['Observation', obsCount, '#93c5fd'],
                      ].map(([label, val, color]) => (
                        <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--bg-input)', borderRadius: 8, fontSize: 13 }}>
                          <span style={{ color }}>{label}</span>
                          <strong className="tabular-nums">{val}</strong>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <div className="ai-panel" style={{ padding: 16, marginTop: 'auto' }}>
                <div className="ai-panel-header" style={{ marginBottom: 10 }}>
                  <span className="flex items-center gap-2" style={{ fontSize: 13.5, fontWeight: 700 }}>
                    <Sparkles size={15} color="#22d3ee" /> AI Executive Summary
                  </span>
                  <button
                    className="btn btn-ai btn-sm"
                    onClick={handleGenerateSummary}
                    disabled={summarizing}
                  >
                    {summarizing ? <Loader2 size={13} className="spin" /> : <Sparkles size={13} />}
                    {summarizing ? 'Generating...' : aiSummary ? 'Regenerate' : 'Generate'}
                  </button>
                </div>
                <p style={{ fontSize: 13, color: aiSummary ? 'var(--text-secondary)' : 'var(--text-muted)', lineHeight: 1.6 }}>
                  {aiSummary || 'Generate a concise, executive-ready risk summary for this audit report using Gemini AI.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DOCUMENTS & AI SCAN TAB */}
      {tab === 'documents' && (
        <div>
          <div className="scanner-banner">
            <div>
              <div className="hero-eyebrow" style={{ marginBottom: 10 }}>
                <Sparkles size={12} /> Gemini 2.5 Flash Document Intelligence
              </div>
              <h3 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 6 }}>
                Intelligent Document Scanner
              </h3>
              <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.55, maxWidth: 620 }}>
                Upload engineering PDFs (including scanned image PDFs), Word documents, Excel logs,
                CSV checklists, TXT notes, or site photos. Gemini extracts structured findings, severity
                ratings, recommended actions, and root-cause investigation questions.
              </p>

              {isAuditor && docs.length > 0 && (
                <div className="flex gap-2 flex-wrap mt-4">
                  {unanalyzedCount > 0 && (
                    <button
                      id="analyze-btn"
                      className="btn btn-ai"
                      onClick={() => handleAnalyze({ force: false })}
                      disabled={analyzing}
                    >
                      {analyzing && scanningDocId === 'all' ? (
                        <><Loader2 size={15} className="spin" /> Scanning Documents...</>
                      ) : (
                        <><Sparkles size={15} /> Scan {unanalyzedCount} Pending Document{unanalyzedCount > 1 ? 's' : ''}</>
                      )}
                    </button>
                  )}
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() => handleAnalyze({ force: true })}
                    disabled={analyzing}
                  >
                    <RefreshCw size={14} className={analyzing ? 'spin' : ''} /> Re-scan All
                  </button>
                </div>
              )}
            </div>

            <div className="scanner-banner-img-wrap">
              <img
                src="/images/ai-scanner.jpg"
                alt="AI Document Scanner"
                className="scanner-banner-img"
              />
              {analyzing && <div className="scan-beam" />}
            </div>
          </div>

          {lastScanReport?.summaries?.length > 0 && (
            <div className="alert alert-success" style={{ flexDirection: 'column', gap: 6 }}>
              <strong style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <CheckCircle2 size={16} /> Last Scan Completed: {lastScanReport.findings_created} finding(s) extracted from {lastScanReport.documents_scanned} file(s)
              </strong>
              {lastScanReport.summaries.map((s, idx) => (
                <span key={idx} style={{ fontSize: 12.5, color: '#a7f3d0' }}>
                  <strong>{s.file}</strong> ({s.mode}): {s.summary}
                </span>
              ))}
            </div>
          )}

          {lastScanReport?.errors?.length > 0 && (
            <div className="alert alert-warning" style={{ flexDirection: 'column', gap: 4 }}>
              <strong style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <AlertTriangle size={16} /> Some files had scanning notices:
              </strong>
              {lastScanReport.errors.map((err, idx) => (
                <span key={idx} style={{ fontSize: 12.5 }}>
                  {err.file}: {err.error}
                </span>
              ))}
            </div>
          )}

          <div className="card">
            {isAuditor && (
              <div {...getRootProps()} className={`upload-zone${isDragActive ? ' dragging' : ''}`} style={{ marginBottom: 22 }}>
                <input {...getInputProps()} />
                <div className="upload-zone-icon">
                  {uploadingFile ? <Loader2 size={24} className="spin" /> : <UploadCloud size={26} />}
                </div>
                <div className="upload-zone-text">
                  {uploadingFile
                    ? 'Uploading & extracting text...'
                    : isDragActive
                    ? 'Drop audit files here to upload'
                    : 'Drag & drop audit documents, or click to browse'}
                </div>
                <div className="upload-zone-sub">
                  PDF (text &amp; scanned), DOCX, XLSX, CSV, TXT, JPG, PNG, WEBP · Max 20 MB per file
                </div>
              </div>
            )}

            {docs.length === 0 ? (
              <div className="empty-state">
                <img src="/images/empty-audit.jpg" alt="No documents" className="empty-state-img" />
                <div className="empty-state-title">No audit documents yet</div>
                <div className="empty-state-desc">
                  Upload your inspection reports, checklists, or site photographs to run Gemini AI scanning.
                </div>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                {docs.map((doc) => {
                  const { cls, Icon, label } = getDocMeta(doc)
                  const charCount = doc.text_content ? doc.text_content.trim().length : 0
                  const isThisScanning = analyzing && scanningDocId === doc.id
                  return (
                    <div key={doc.id} className="doc-row">
                      <div className="flex gap-3 items-center" style={{ minWidth: 0, flex: 1 }}>
                        <div className={`doc-type-icon ${cls}`}>
                          <Icon size={20} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 14, fontWeight: 600 }} className="truncate">{doc.file_name}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 2 }}>
                            <span>{label} · {(Number(doc.file_size_bytes || 0) / 1024).toFixed(1)} KB</span>
                            {charCount > 0 ? (
                              <span style={{ color: '#38bdf8' }}>{charCount.toLocaleString()} chars extracted</span>
                            ) : cls === 'image' ? (
                              <span style={{ color: '#22d3ee' }}>AI Vision ready</span>
                            ) : (
                              <span>Will use AI Vision / PDF scan</span>
                            )}
                            <span style={{ color: doc.gemini_analyzed ? '#34d399' : '#fbbf24', fontWeight: 600 }}>
                              {doc.gemini_analyzed ? '✓ AI Scanned' : '• Pending scan'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-2 items-center">
                        {charCount > 0 && (
                          <button
                            className="btn btn-ghost btn-sm"
                            title="Preview extracted text"
                            onClick={() => setPreviewDoc(doc)}
                          >
                            <Eye size={14} /> Preview
                          </button>
                        )}
                        {isAuditor && (
                          <button
                            className="btn btn-outline btn-sm"
                            disabled={analyzing}
                            onClick={() => handleAnalyze({ force: true, document_id: doc.id })}
                          >
                            {isThisScanning ? (
                              <Loader2 size={13} className="spin" />
                            ) : (
                              <Sparkles size={13} />
                            )}
                            {doc.gemini_analyzed ? 'Re-scan' : 'Scan'}
                          </button>
                        )}
                        {isAuditor && (
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => deleteDoc.mutate(doc.id)}
                            style={{ color: '#f87171' }}
                            title="Remove document"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Ask AI About Uploaded Documents (Q&A) */}
          <div className="ai-panel" style={{ marginTop: 20 }}>
            <div className="ai-panel-header">
              <span className="flex items-center gap-2" style={{ fontSize: 15, fontWeight: 700 }}>
                <MessageSquare size={16} color="var(--accent-bright)" /> Ask AI About Uploaded Documents
              </span>
              <span className="text-xs text-muted">{docs.length} document(s) in context</span>
            </div>

            <form onSubmit={handleAskDocument} className="flex gap-2" style={{ marginBottom: 14 }}>
              <input
                className="form-input"
                placeholder="Ask a question about the uploaded PDFs, spreadsheets, or findings..."
                value={qaQuestion}
                onChange={(e) => setQaQuestion(e.target.value)}
                disabled={askingQa || docs.length === 0}
              />
              <button
                type="submit"
                className="btn btn-ai"
                disabled={askingQa || !qaQuestion.trim() || docs.length === 0}
              >
                {askingQa ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
                {askingQa ? 'Thinking...' : 'Ask AI'}
              </button>
            </form>

            {qaHistory.length === 0 ? (
              <p className="text-sm text-muted">
                {docs.length === 0
                  ? 'Upload at least one document above to ask AI questions about its content.'
                  : 'Example: "What critical safety hazards were found?" or "Which equipment is missing calibration?"'}
              </p>
            ) : (
              <div style={{ display: 'grid', gap: 12 }}>
                {qaHistory.map((item, idx) => (
                  <div key={idx} className="ai-finding-card" style={{ borderLeftColor: 'var(--accent)' }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-bright)', marginBottom: 6 }}>
                      Q: {item.question}
                    </div>
                    <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                      {item.answer}
                    </div>
                    {item.docs?.length > 0 && (
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 8 }}>
                        Sources: {item.docs.join(', ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* FINDINGS TAB */}
      {tab === 'findings' && (
        <div>
          <div className="flex justify-between items-center flex-wrap gap-2" style={{ marginBottom: 16 }}>
            <div className="text-sm text-muted">
              {findings.length} finding(s) recorded · {confirmedCount} confirmed
            </div>
            {isAuditor && (
              <div className="flex gap-2">
                {docs.length > 0 && (
                  <button
                    className="btn btn-ai btn-sm"
                    onClick={() => {
                      setTab('documents')
                      handleAnalyze({ force: unanalyzedCount === 0 })
                    }}
                    disabled={analyzing}
                  >
                    <Sparkles size={14} /> {unanalyzedCount > 0 ? 'Scan Pending Docs' : 'Re-scan Docs'}
                  </button>
                )}
                <button className="btn btn-primary btn-sm" onClick={() => setFindingModal(true)}>
                  <Plus size={15} /> Add Manual Finding
                </button>
              </div>
            )}
          </div>

          {findings.length === 0 ? (
            <div className="card empty-state">
              <img src="/images/empty-audit.jpg" alt="No findings" className="empty-state-img" />
              <div className="empty-state-title">No findings extracted yet</div>
              <div className="empty-state-desc">
                Upload a document in the Documents &amp; AI Scan tab and click Scan, or add a manual finding.
              </div>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              {findings.map((f) => {
                let parsedAI = null
                try {
                  parsedAI = f.ai_raw_output ? JSON.parse(f.ai_raw_output) : null
                } catch (_) {}

                return (
                  <div
                    key={f.id}
                    className={`ai-finding-card sev-${f.severity}${f.confirmed_by ? ' confirmed' : ''}`}
                  >
                    <div className="flex justify-between items-center flex-wrap gap-2" style={{ marginBottom: 10 }}>
                      <div className="flex gap-2 items-center flex-wrap">
                        <span className={`badge badge-${f.severity}`}>{f.severity}</span>
                        {f.source === 'ai_suggested' && (
                          <span className="ai-badge"><Sparkles size={10} /> Gemini AI</span>
                        )}
                        {f.is_recurring && (
                          <span className="badge badge-recurring"><Repeat2 size={11} /> Recurring</span>
                        )}
                        {f.confirmed_by && (
                          <span style={{ fontSize: 12, color: '#34d399', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <CheckCircle2 size={13} /> Confirmed
                          </span>
                        )}
                      </div>

                      <div className="flex gap-2">
                        {isAuditor && !f.confirmed_by && (
                          <button className="btn btn-success btn-sm" onClick={() => confirmFinding.mutate(f.id)}>
                            Confirm
                          </button>
                        )}
                        {isAuditor && f.source === 'ai_suggested' && !f.confirmed_by && (
                          <button className="btn btn-danger btn-sm" onClick={() => deleteFinding.mutate(f.id)}>
                            Dismiss
                          </button>
                        )}
                        <button className="btn btn-outline btn-sm" onClick={() => navigate(`/findings/${f.id}`)}>
                          Details <ArrowRight size={13} />
                        </button>
                      </div>
                    </div>

                    <h4 style={{ fontSize: 15.5, fontWeight: 700, marginBottom: 5, color: 'var(--text-primary)' }}>{f.title}</h4>
                    <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>{f.description}</p>

                    {parsedAI?.suggested_action && (
                      <div
                        style={{
                          marginTop: 10,
                          padding: '9px 12px',
                          background: 'var(--accent-glow)',
                          borderRadius: 8,
                          borderLeft: '3px solid var(--accent)',
                          fontSize: 12.5,
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <strong style={{ color: 'var(--accent-bright)' }}>Recommended Action: </strong>
                        {parsedAI.suggested_action}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* CHECKLIST TAB */}
      {tab === 'checklist' && (
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 16 }}>
            <ListChecks size={17} color="#60a5fa" /> Checklist Responses
          </h3>
          {data.checklist_responses?.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-title">No checklist responses yet</div>
              <div className="empty-state-desc">Responses linked to this audit template will appear here.</div>
            </div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr><th>Item #</th><th>Response</th><th>Comment</th></tr>
                </thead>
                <tbody>
                  {data.checklist_responses.map((r) => (
                    <tr key={r.id}>
                      <td className="mono">{r.checklist_item_id}</td>
                      <td>
                        <span
                          className={`badge badge-${
                            r.response === 'yes' ? 'closed' : r.response === 'no' ? 'critical' : r.response === 'partial' ? 'major' : 'observation'
                          }`}
                        >
                          {r.response}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>{r.comment || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Manual Finding Modal */}
      {findingModal && (
        <div className="modal-overlay" onClick={() => setFindingModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Manual Finding</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setFindingModal(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="form-group">
              <label className="form-label">Finding Title *</label>
              <input
                className="form-input"
                placeholder="e.g. Missing calibration label on torque wrench #14"
                value={newFinding.title}
                onChange={(e) => setNewFinding((p) => ({ ...p, title: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Severity *</label>
              <select
                className="form-select"
                value={newFinding.severity}
                onChange={(e) => setNewFinding((p) => ({ ...p, severity: e.target.value }))}
              >
                <option value="critical">Critical</option>
                <option value="major">Major</option>
                <option value="minor">Minor</option>
                <option value="observation">Observation</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Detailed Description *</label>
              <textarea
                className="form-textarea"
                rows={4}
                placeholder="Describe the non-conformance, location, and evidence observed..."
                value={newFinding.description}
                onChange={(e) => setNewFinding((p) => ({ ...p, description: e.target.value }))}
              />
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setFindingModal(false)}>Cancel</button>
              <button
                className="btn btn-primary"
                disabled={!newFinding.title.trim() || !newFinding.description.trim() || addFinding.isPending}
                onClick={() => addFinding.mutate(newFinding)}
              >
                {addFinding.isPending ? 'Saving...' : 'Save Finding'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Document Extracted Text Preview Modal */}
      {previewDoc && (
        <div className="modal-overlay" onClick={() => setPreviewDoc(null)}>
          <div className="modal" style={{ maxWidth: 720 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 className="modal-title">Extracted Text Preview</h3>
                <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>{previewDoc.file_name}</p>
              </div>
              <button className="btn btn-ghost btn-icon" onClick={() => setPreviewDoc(null)}>
                <X size={18} />
              </button>
            </div>
            <pre
              className="mono"
              style={{
                background: 'var(--bg-input)',
                border: '1px solid var(--border)',
                borderRadius: 10,
                padding: 16,
                maxHeight: 420,
                overflowY: 'auto',
                fontSize: 12,
                color: 'var(--text-secondary)',
                whiteSpace: 'pre-wrap',
                lineHeight: 1.55,
              }}
            >
              {previewDoc.text_content?.slice(0, 12000) || 'No text extracted.'}
            </pre>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setPreviewDoc(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Send Audit Report Email Modal */}
      {emailModal && (
        <div className="modal-overlay" onClick={() => setEmailModal(false)}>
          <div className="modal" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 className="modal-title">Send Audit Findings Email</h3>
                <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
                  Generate and send a professional email directly via Gmail SMTP
                </p>
              </div>
              <button className="btn btn-ghost btn-icon" onClick={() => setEmailModal(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSendEmail}>
              <div className="form-group">
                <label className="form-label">Recipient Email(s) *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="manager@company.com, safety@company.com"
                  value={emailForm.to}
                  onChange={(e) => setEmailForm((f) => ({ ...f, to: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <div className="flex justify-between items-center" style={{ marginBottom: 7 }}>
                  <label className="form-label" style={{ marginBottom: 0 }}>Subject *</label>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={handleDraftEmail}
                    disabled={draftingEmail}
                  >
                    {draftingEmail ? <Loader2 size={13} className="spin" /> : <Sparkles size={13} />}
                    {draftingEmail ? 'Drafting...' : 'AI Draft Email'}
                  </button>
                </div>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Audit Findings Report..."
                  value={emailForm.subject}
                  onChange={(e) => setEmailForm((f) => ({ ...f, subject: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Message Body *</label>
                <textarea
                  className="form-textarea"
                  rows={9}
                  placeholder="Write or AI-draft the audit findings email..."
                  value={emailForm.body}
                  onChange={(e) => setEmailForm((f) => ({ ...f, body: e.target.value }))}
                  required
                />
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setEmailModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={sendingEmail}>
                  {sendingEmail ? <Loader2 size={15} className="spin" /> : <Send size={15} />}
                  {sendingEmail ? 'Sending...' : 'Send Email'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
