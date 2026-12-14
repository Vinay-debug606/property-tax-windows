import React, { useState, useEffect, useCallback } from 'react'

/* ---------- Stat card ---------- */
export function StatCard({ label, value, sub, icon, tone = '' }) {
  return (
    <div className={`card stat-card h-100 ${tone}`}>
      <div className="card-body d-flex justify-content-between align-items-start">
        <div>
          <div className="stat-label">{label}</div>
          <div className="stat-value">{value}</div>
          {sub && <div className="stat-sub">{sub}</div>}
        </div>
        {icon && (
          <div className="feature-icon mb-0" style={{ width: 40, height: 40, fontSize: 17 }}>{icon}</div>
        )}
      </div>
    </div>
  )
}

/* ---------- Loading ---------- */
export function Loader({ text = 'Loading…' }) {
  return (
    <div className="page-loader">
      <div className="text-center">
        <div className="spinner-border text-primary mb-2" role="status" />
        <div className="text-muted small">{text}</div>
      </div>
    </div>
  )
}

export function InlineSpinner() {
  return <span className="spinner-border spinner-inline ms-1" role="status" />
}

/* ---------- Empty state ---------- */
export function EmptyState({ icon = '📂', title, hint, action }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon}</div>
      <h6 className="mb-1" style={{ color: 'var(--text)' }}>{title}</h6>
      {hint && <p className="small mb-2">{hint}</p>}
      {action}
    </div>
  )
}

/* ---------- Status badge ---------- */
export function StatusBadge({ status }) {
  const cls = {
    Paid: 'badge-paid', Pending: 'badge-pending', Overdue: 'badge-overdue',
    Success: 'badge-paid', High: 'badge-high', Medium: 'badge-medium', Low: 'badge-low',
    Unread: 'badge-pending', Read: 'badge-low', Sent: 'badge-paid',
  }[status] || 'bg-secondary'
  return <span className={`badge ${cls}`}>{status}</span>
}

/* ---------- Toasts ---------- */
let toastId = 0
export function ToastZone({ toasts }) {
  return (
    <div className="toast-zone">
      {toasts.map((t) => (
        <div key={t.id} className={`toast-item ${t.type}`}>
          <div className="d-flex gap-2 align-items-start">
            <span>{t.type === 'success' ? '✅' : t.type === 'error' ? '⚠️' : 'ℹ️'}</span>
            <span>{t.message}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

export function useToasts() {
  const [toasts, setToasts] = useState([])
  const push = useCallback((message, type = 'info') => {
    const id = ++toastId
    setToasts((t) => [...t, { id, message, type }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200)
  }, [])
  return { toasts, push }
}

/* ---------- Confirm dialog ---------- */
export function ConfirmDialog({ show, title, message, confirmText = 'Confirm', danger,
                               onConfirm, onCancel }) {
  if (!show) return null
  return (
    <div className="modal d-block" tabIndex="-1" style={{ background: 'rgba(15,23,42,.55)' }}>
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content" style={{ borderRadius: 14 }}>
          <div className="modal-header border-0 pb-0">
            <h5 className="modal-title">{title}</h5>
            <button type="button" className="btn-close" onClick={onCancel} />
          </div>
          <div className="modal-body text-muted">{message}</div>
          <div className="modal-footer border-0 pt-0">
            <button className="btn btn-outline-secondary" onClick={onCancel}>Cancel</button>
            <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------- Page header ---------- */
export function PageHead({ title, subtitle, actions }) {
  return (
    <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-4">
      <div>
        <h3 className="mb-1">{title}</h3>
        {subtitle && <p className="text-muted mb-0" style={{ fontSize: 14 }}>{subtitle}</p>}
      </div>
      {actions}
    </div>
  )
}
