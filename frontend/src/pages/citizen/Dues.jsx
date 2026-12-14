import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { inr, errMsg } from '../../api'
import { PageHead, Loader, EmptyState, StatusBadge, useToasts, ToastZone } from '../../components/ui'

export default function Dues() {
  const { toasts, push } = useToasts()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    api.get('/tax/dues').then((r) => setData(r.data)).catch((e) => push(errMsg(e), 'error'))
      .finally(() => setLoading(false))
  }
  useEffect(load, [])

  if (loading) return <Loader text="Computing your dues…" />
  if (!data) return null

  return (
    <>
      <PageHead title="⏰ Current Tax Dues"
        subtitle="Live amounts including overdue penalty computed from current tax settings."
        actions={<button className="btn btn-outline-secondary" onClick={load}>↻ Refresh</button>} />

      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="card stat-card stat-amber p-3">
            <div className="stat-label">Total Pending</div>
            <div className="stat-value">{inr(data.total_pending)}</div>
            <div className="stat-sub">{data.due_count} open record(s)</div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card p-3">
            <div className="stat-label">⚠️ Note</div>
            <div className="small text-muted mt-1" style={{ lineHeight: 1.6 }}>
              Penalty and rebate use the current configurable illustrative settings.
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card p-3">
            <div className="stat-label">💳 Payment</div>
            <div className="small text-muted mt-1" style={{ lineHeight: 1.6 }}>
              Simulated payment — no real money is charged. Receipts are generated from
              verified database records.
            </div>
          </div>
        </div>
      </div>

      {data.dues.length === 0 ? (
        <div className="card">
          <EmptyState icon="🎉" title="No pending dues!"
            hint="All your tax records are cleared. Great job!"
            action={<Link to="/citizen/receipts" className="btn btn-outline-primary btn-sm">
              View receipts</Link>} />
        </div>
      ) : (
        <div className="card">
          <div className="table-responsive">
            <table className="table table-hover mb-0">
              <thead>
                <tr>
                  <th>Property</th><th>Address</th><th>Tax Year</th><th>Due Date</th>
                  <th>Status</th><th className="text-end">Base</th>
                  <th className="text-end">Penalty</th><th className="text-end">Payable Now</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.dues.map((d) => (
                  <tr key={d.record_id}>
                    <td className="mono fw-bold">{d.property_id}</td>
                    <td>{d.address}</td>
                    <td>{d.tax_year}</td>
                    <td>{d.due_date}</td>
                    <td>
                      <StatusBadge status={d.status} />
                      {d.overdue_months > 0 && (
                        <div className="small text-danger">{d.overdue_months} mo overdue</div>
                      )}
                    </td>
                    <td className="text-end">{inr(d.base_tax)}</td>
                    <td className="text-end text-danger">{inr(d.penalty)}</td>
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
          <div className="card-footer bg-transparent small text-muted">
            Total payable across all open records: <strong>{inr(data.total_pending)}</strong>
          </div>
        </div>
      )}
      <ToastZone toasts={toasts} />
    </>
  )
}
