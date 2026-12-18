import { format, formatDistanceToNow, parseISO, isValid } from 'date-fns'

/**
 * Format an ISO date string as "Jan 15, 2025"
 */
export function formatDate(date) {
  if (!date) return '—'
  const d = typeof date === 'string' ? parseISO(date) : date
  return isValid(d) ? format(d, 'MMM d, yyyy') : '—'
}

/**
 * Format as "Jan 15, 2025 · 3:40 PM"
 */
export function formatDateTime(date) {
  if (!date) return '—'
  const d = typeof date === 'string' ? parseISO(date) : date
  return isValid(d) ? format(d, 'MMM d, yyyy · h:mm a') : '—'
}

/**
 * Relative time: "3 hours ago"
 */
export function timeAgo(date) {
  if (!date) return '—'
  const d = typeof date === 'string' ? parseISO(date) : date
  return isValid(d) ? formatDistanceToNow(d, { addSuffix: true }) : '—'
}

/**
 * Returns true if the date is in the past
 */
export function isOverdue(date) {
  if (!date) return false
  const d = typeof date === 'string' ? parseISO(date) : date
  return isValid(d) && d < new Date()
}

/**
 * Capitalize first letter
 */
export function capitalize(str) {
  if (!str) return ''
  return str.charAt(0).toUpperCase() + str.slice(1).replace(/_/g, ' ')
}

/**
 * Severity → color class
 */
export function severityColor(severity) {
  const map = {
    critical: '#ef4444',
    major: '#f97316',
    minor: '#eab308',
    observation: '#3b82f6',
  }
  return map[severity] || '#94a3b8'
}

/**
 * CAPA status → color
 */
export function statusColor(status) {
  const map = {
    open: '#f59e0b',
    pending_review: '#6366f1',
    resubmit_required: '#ef4444',
    closed: '#10b981',
    draft: '#64748b',
    in_progress: '#3b82f6',
    completed: '#8b5cf6',
  }
  return map[status] || '#94a3b8'
}
