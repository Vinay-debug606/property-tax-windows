import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { inr, errMsg } from '../../api'
import { useAuth } from '../../auth'
import { StatCard, Loader, StatusBadge, EmptyState, useToasts, ToastZone } from '../../components/ui'

export default function CitizenDashboard() {
  const { user } = useAuth()
  const { toasts, push } = useToasts()
  const [summary, setSummary] = useState(null)
  const [dues, setDues] = useState(null)
  const [reminders, setReminders] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    try {
      const [s, d, r] = await Promise.all([
        api.get('/tax/summary'), api.get('/tax/dues'), api.get('/reminders/mine'),
      ])
      setSummary(s.data); setDues(d.data); setReminders(r.data.slice(0, 4))
    } catch (e) { push(errMsg(e), 'error') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  if (loading) return <Loader text="Loading your dashboard…" />
  if (!summary) return <EmptyState title="No data yet" hint="Add your first property to get started." />

  return (
    <>
      {/* Welcome banner */}
      <div className="card p-4 mb-4" style={{
        background: 'linear-gradient(120deg, #102a43, #1d4ed8)', color: '#fff', border: 'none',
      }}>
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
          <div>
            <h4 className="mb-1" style={{ color: '#fff' }}>Welcome back, {user?.name} 👋</h4>
            <p className="mb-0" style={{ color: '#cbd5e1', fontSize: 14 }}>
              Here is the latest status of your properties and tax payments.
            </p>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            <Link to="/citizen/pay" className="btn btn-light btn-sm">🛒 Make Payment</Link>
            <Link to="/citizen/add-property" className="btn btn-teal btn-sm">➕ Add Property</Link>
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <StatCard label="Registered Properties" value={summary.total_properties}
            sub={`${summary.total_records} tax records`} icon="🏠" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Current Tax Dues" value={inr(summary.total_pending)}
            sub={`${summary.pending_records} pending record(s)`} icon="⏰" tone="stat-amber" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Total Tax Paid" value={inr(summary.total_paid)}
            sub={`${summary.paid_records} record(s) cleared`} icon="✅" tone="stat-green" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Upcoming Due Date" value={summary.next_due_date || '—'}
            sub="Next open tax record" icon="📅" tone="stat-teal" />
        </div>
      </div>

      <div className="row g-4">
        {/* Recent payments */}
        <div className="col-lg-7">
          <div className="card h-100">
            <div className="card-header d-flex justify-content-between align-items-center">
              <span>💳 Recent Payments</span>
              <Link to="/citizen/payments" className="small">View all →</Link>
            </div>
            <div className="card-body p-0">
              {summary.recent_payments.length === 0 ? (
                <EmptyState icon="🧾" title="No payments yet"
                  hint="Your successful payments will appear here."
                  action={<Link to="/citizen/dues" className="btn btn-primary btn-sm">View Dues</Link>} />
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover mb-0">
                    <thead><tr>
                      <th>Receipt</th><th>Date</th><th>Mode</th><th className="text-end">Amount</th>
                    </tr></thead>
                    <tbody>
                      {summary.recent_payments.map((p) => (
                        <tr key={p.id}>
                          <td className="mono">{p.receipt_number}</td>
                          <td>{p.payment_date}</td>
                          <td><span className="badge bg-secondary">{p.payment_mode}</span></td>
                          <td className="text-end fw-bold">{inr(p.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Latest notifications */}
        <div className="col-lg-5">
          <div className="card h-100">
            <div className="card-header d-flex justify-content-between align-items-center">
              <span>🔔 Latest Notifications</span>
              <Link to="/citizen/notifications" className="small">All →</Link>
            </div>
            <div className="card-body">
              {reminders.length === 0 ? (
                <EmptyState icon="🔕" title="No notifications"
                  hint="Generate reminders from the Notifications page." />
              ) : reminders.map((r) => (
                <div className="d-flex gap-2 py-2" key={r.id}
                     style={{ borderBottom: '1px dashed var(--border)' }}>
                  <span>{r.reminder_type.includes('Overdue') ? '🚨' :
                    r.reminder_type.includes('today') ? '⏰' : '📩'}</span>
                  <div>
                    <div className="small" style={{ lineHeight: 1.55 }}>{r.message}</div>
                    <div className="d-flex gap-2 mt-1">
                      <StatusBadge status={r.risk_level} />
                      <span className="badge bg-light text-dark">{r.priority}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Dues snapshot */}
      <div className="card mt-4">
        <div className="card-header d-flex justify-content-between align-items-center">
          <span>🏠 Dues by Property</span>
          <Link to="/citizen/dues" className="small">Open Current Tax Dues →</Link>
        </div>
        <div className="card-body p-0">
          {dues.dues.length === 0 ? (
            <EmptyState icon="🎉" title="All clear!" hint="You have no pending tax dues." />
          ) : (
            <div className="table-responsive">
              <table className="table mb-0">
                <thead><tr>
                  <th>Property</th><th>Address</th><th>Tax Year</th><th>Due Date</th>
                  <th>Status</th><th className="text-end">Payable Now</th><th /></tr>
                </thead>
                <tbody>
                  {dues.dues.map((d) => (
                    <tr key={d.record_id}>
                      <td className="mono fw-bold">{d.property_id}</td>
                      <td>{d.address}</td>
                      <td>{d.tax_year}</td>
                      <td>{d.due_date}</td>
                      <td><StatusBadge status={d.status} /></td>
                      <td className="text-end fw-bold">{inr(d.payable_now)}</td>
                      <td className="text-end">
                        <Link to={`/citizen/pay?record=${d.record_id}`}
                              className="btn btn-primary btn-sm">Pay Now</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ToastZone toasts={toasts} />
    </>
  )
}

function ToastRender({ toasts }) { return null } // toasts zone is global
