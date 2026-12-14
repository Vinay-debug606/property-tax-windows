import React, { useEffect, useState } from 'react'
import api, { errMsg } from '../../api'
import { PageHead, Loader, EmptyState, StatusBadge, useToasts, ToastZone } from '../../components/ui'

/* Simulated AI reminder notifications (recorded in DB; no SMS/WhatsApp claimed) */
export default function Notifications() {
  const { toasts, push } = useToasts()
  const [rows, setRows] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = () => api.get('/reminders/mine').then((r) => setRows(r.data))
    .catch((e) => push(errMsg(e), 'error'))

  useEffect(() => { load() }, [])

  const generate = async () => {
    setBusy(true)
    try {
      const { data } = await api.post('/reminders/generate')
      push(`Generated ${data.created} reminder(s). ${data.notice}`, 'success')
      load()
    } catch (e) { push(errMsg(e), 'error') } finally { setBusy(false) }
  }

  const markRead = async (id) => {
    try { await api.post(`/reminders/${id}/read`); load() }
    catch (e) { push(errMsg(e), 'error') }
  }

  if (!rows) return <Loader text="Loading notifications…" />

  return (
    <>
      <PageHead title="🔔 Notifications & Reminders"
        subtitle="AI-prioritised in-app reminders recorded in the database."
        actions={
          <button className="btn btn-primary" onClick={generate} disabled={busy}>
            {busy ? 'Generating…' : '⚡ Generate reminders for my dues'}
          </button>} />

      <div className="alert alert-info small">
        📩 <strong>Simulated delivery:</strong> reminders are recorded and displayed inside
        the dashboard only. No SMS/WhatsApp messages are actually sent unless an authorised
        messaging service is integrated (future scope).
      </div>

      {rows.length === 0 ? (
        <div className="card">
          <EmptyState icon="🔕" title="No reminders yet"
            hint="Click 'Generate reminders' to create due-date notifications for your open tax records." />
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {rows.map((r) => {
            const icon = r.reminder_type.includes('Overdue') ? '🚨'
              : r.reminder_type.includes('today') ? '⏰'
              : r.reminder_type.includes('Upcoming') ? '📅' : '📩'
            return (
              <div key={r.id} className={`card p-3 ${r.status === 'Unread' ? 'border-primary' : ''}`}>
                <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap">
                  <div className="d-flex gap-3">
                    <div style={{ fontSize: 26 }}>{icon}</div>
                    <div>
                      <div className="d-flex gap-2 align-items-center flex-wrap mb-1">
                        <strong>{r.reminder_type}</strong>
                        <span className="badge bg-secondary">{r.property_id}</span>
                        <StatusBadge status={r.risk_level} />
                        <span className="badge bg-light text-dark">{r.priority} reminder</span>
                        <StatusBadge status={r.status} />
                      </div>
                      <div className="text-muted small" style={{ lineHeight: 1.6 }}>{r.message}</div>
                      <div className="text-muted" style={{ fontSize: 11.5 }}>{r.created_at}</div>
                    </div>
                  </div>
                  {r.status === 'Unread' && (
                    <button className="btn btn-sm btn-outline-primary"
                            onClick={() => markRead(r.id)}>Mark as read</button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
      <ToastZone toasts={toasts} />
    </>
  )
}
