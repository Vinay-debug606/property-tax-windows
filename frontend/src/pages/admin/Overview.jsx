import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { inr, errMsg } from '../../api'
import { StatCard, Loader, useToasts, ToastZone } from '../../components/ui'
import { BarChart, PieChart, ChartBox, ROYAL, TEAL, GREEN, AMBER } from '../../components/charts'

export default function AdminOverview() {
  const { toasts, push } = useToasts()
  const [ov, setOv] = useState(null)
  const [collections, setCollections] = useState(null)
  const [paidPending, setPaidPending] = useState(null)
  const [types, setTypes] = useState(null)
  const [risk, setRisk] = useState(null)

  useEffect(() => {
    Promise.all([
      api.get('/admin/overview'), api.get('/admin/charts/monthly-collections'),
      api.get('/admin/charts/paid-vs-pending'), api.get('/admin/charts/property-types'),
      api.get('/ml/risk/distribution'),
    ]).then(([a, b, c, d, e]) => {
      setOv(a.data); setCollections(b.data); setPaidPending(c.data)
      setTypes(d.data); setRisk(e.data.distribution)
    }).catch((e) => push(errMsg(e), 'error'))
  }, [])

  if (!ov) return <Loader text="Loading admin overview…" />

  return (
    <>
      <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-4">
        <div>
          <h3 className="mb-1">🛡️ Admin Overview</h3>
          <p className="text-muted mb-0" style={{ fontSize: 14 }}>
            Live platform statistics computed from the SQLite database.
          </p>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <Link to="/admin/analytics" className="btn btn-outline-primary btn-sm">📈 KPI Analytics</Link>
          <Link to="/admin/risk" className="btn btn-navy btn-sm">🧠 AI Risk Prediction</Link>
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-6 col-xl-2">
          <StatCard label="Registered Citizens" value={ov.total_citizens} icon="👥" />
        </div>
        <div className="col-6 col-xl-2">
          <StatCard label="Total Properties" value={ov.total_properties} icon="🏘️" tone="stat-teal" />
        </div>
        <div className="col-6 col-xl-2">
          <StatCard label="Tax Collected" value={inr(ov.total_collected)} icon="💰" tone="stat-green" />
        </div>
        <div className="col-6 col-xl-2">
          <StatCard label="Pending Tax" value={inr(ov.total_pending)} icon="⏳" tone="stat-amber" />
        </div>
        <div className="col-6 col-xl-2">
          <StatCard label="On-Time Rate" value={`${ov.on_time_rate}%`} icon="🎯" tone="stat-teal"
                    sub={`${ov.total_payments} payments`} />
        </div>
        <div className="col-6 col-xl-2">
          <StatCard label="Overdue Properties" value={ov.overdue_properties} icon="🚨" tone="stat-red"
                    sub={`${ov.pending_records} open records`} />
        </div>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-8">
          <div className="card p-4 h-100">
            <div className="d-flex justify-content-between mb-2">
              <h6 className="mb-0">A. Monthly Collection Chart</h6>
              <Link to="/admin/collections" className="small">Details →</Link>
            </div>
            <BarChart labels={collections?.labels || []} values={collections?.values || []}
                      label="Collected (₹)" color={ROYAL} />
          </div>
        </div>
        <div className="col-lg-4">
          <div className="card p-4 h-100">
            <h6 className="mb-2">B. Paid vs Pending Tax</h6>
            <PieChart labels={paidPending?.labels || []} values={paidPending?.values || []} />
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-4">
          <div className="card p-4 h-100">
            <h6 className="mb-2">D. Property Type Distribution</h6>
            <PieChart labels={types?.labels || []} values={types?.values || []} />
          </div>
        </div>
        <div className="col-lg-4">
          <div className="card p-4 h-100">
            <h6 className="mb-2">🧠 AI Risk Distribution</h6>
            <PieChart labels={['Low', 'Medium', 'High']}
                      values={[risk?.Low || 0, risk?.Medium || 0, risk?.High || 0]} />
            <div className="small text-muted mt-2">
              Trained on synthetic demo data · advisory only
            </div>
          </div>
        </div>
        <div className="col-lg-4">
          <div className="card p-4 h-100">
            <h6 className="mb-2">Quick actions</h6>
            <div className="d-flex flex-column gap-2">
              <Link to="/admin/pending" className="btn btn-outline-primary btn-sm text-start">
                ⏳ Review pending payments ({ov.pending_records})
              </Link>
              <Link to="/admin/reminders" className="btn btn-outline-primary btn-sm text-start">
                🔔 Manage reminders ({ov.unread_reminders} unread)
              </Link>
              <Link to="/admin/reports" className="btn btn-outline-primary btn-sm text-start">
                📄 Generate reports (CSV / Excel)
              </Link>
              <Link to="/admin/citizens" className="btn btn-outline-primary btn-sm text-start">
                👥 Manage citizens ({ov.total_citizens})
              </Link>
              <Link to="/admin/settings" className="btn btn-outline-secondary btn-sm text-start">
                ⚙️ Tax settings
              </Link>
            </div>
            <div className="alert alert-warning small mt-3 mb-0">
              All values are live from the database — not hardcoded.
            </div>
          </div>
        </div>
      </div>
      <ToastZone toasts={toasts} />
    </>
  )
}
