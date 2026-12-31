export function money(amount, currency = 'GHS') {
  const n = Number(amount || 0)
  return `${currency} ${n.toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function minorToMajor(minor) {
  return Number(minor || 0) / 100
}

export function formatDate(value, withTime = true) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  const date = d.toLocaleDateString('en-GH', { day: 'numeric', month: 'short', year: 'numeric' })
  if (!withTime) return date
  return `${date}, ${d.toLocaleTimeString('en-GH', { hour: '2-digit', minute: '2-digit' })}`
}

export function timeAgo(value) {
  if (!value) return ''
  const d = new Date(value)
  const secs = Math.max(1, Math.floor((Date.now() - d.getTime()) / 1000))
  if (secs < 60) return 'just now'
  const mins = Math.floor(secs / 60)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}

export function statusLabel(status) {
  const map = {
    PENDING_PAYMENT: 'Awaiting payment',
    PAID: 'Paid',
    SUBMITTED: 'Processing',
    SUCCESS: 'Delivered',
    FAILED: 'Failed',
    SUPERVISED: 'Needs review',
    REFUNDED: 'Refunded',
    EXPIRED: 'Expired',
    requested: 'Requested',
    processing: 'Processing',
    paid: 'Paid',
    rejected: 'Rejected',
    pending: 'Pending',
    refunded: 'Refunded',
    active: 'Active',
    suspended: 'Suspended',
  }
  return map[status] || status || '—'
}

export function statusTone(status) {
  const map = {
    SUCCESS: 'bg-emerald-100 text-emerald-700',
    PAID: 'bg-sky-100 text-sky-700',
    SUBMITTED: 'bg-indigo-100 text-indigo-700',
    PENDING_PAYMENT: 'bg-slate-100 text-slate-600',
    FAILED: 'bg-rose-100 text-rose-700',
    SUPERVISED: 'bg-amber-100 text-amber-800',
    EXPIRED: 'bg-slate-100 text-slate-500',
    REFUNDED: 'bg-violet-100 text-violet-700',
    requested: 'bg-amber-100 text-amber-800',
    processing: 'bg-sky-100 text-sky-700',
    paid: 'bg-emerald-100 text-emerald-700',
    rejected: 'bg-rose-100 text-rose-700',
    pending: 'bg-slate-100 text-slate-600',
    refunded: 'bg-violet-100 text-violet-700',
    failed: 'bg-rose-100 text-rose-700',
    active: 'bg-emerald-100 text-emerald-700',
    suspended: 'bg-rose-100 text-rose-700',
  }
  return map[status] || 'bg-slate-100 text-slate-600'
}
