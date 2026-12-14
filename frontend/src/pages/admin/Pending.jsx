import React, { useEffect, useState } from 'react'
import api, { inr, errMsg } from '../../api'
import { PageHead, Loader, EmptyState, StatusBadge, useToasts, ToastZone } from '../../components/ui'

export default function Pending() {
  const { toasts, push } = useToasts()
  const [records, setRecords] = useState(null)
  const [q, setQ] = useState('')

  const load = () => api.get('/admin/tax-records', { params: { status: 'Pending' } })
    .then(async (r) => {
      const overdue = await api.get('/admin/tax-records', { params: { status: 'Overdue' } })
      setRecords([...r.data, ...overdue.data])
    }).catch((e) => push(errMsg(e), 'error'))

  useEffect(() => { load() }, [])

  if (!records) return <Loader text="Loading pending payments…" />

  const filtered = records.filter((r) =>
    [r.property_id, r.owner, r.tax_year].join(' ').toLowerCase().includes(q.toLowerCase()))
  const total = filtered.reduce((s, r) => s + r.total_amount, 0)

  return (
    <>
      <PageHead title="⏳ Pending Payments"
        subtitle="Open tax records across all citizens, sorted by due date."
        actions={<button className="btn btn-outline-secondary" onClick={load}>↻ Refresh</button>} />

      <div className="row g-3 mb-3">
        <div className="col-md-4">
          <div className="card stat-card stat-amber p-3">
            <div className="stat-label">Open Records</div>
            <div className="stat-value">{filtered.length}</div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card stat-card stat-red p-3">
            <div className="stat-label">Total Outstanding</div>
            <div className="stat-value">{inr(total)}</div>
          </div>
        </div>
        <div className="col-md-4 d-flex align-items-center">
          <input className="form-control" placeholder="🔍 Search property or owner…"
                 value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card"><EmptyState icon="🎉" title="No pending payments" hint="All records are cleared." /></div>
      ) : (
        <div className="card">
          <div className="table-responsive">
            <table className="table table-hover mb-0">
              <thead><tr>
                <th>Property</th><th>Owner</th><th>Tax Year</th><th>Due Date</th>
                <th>Status</th><th className="text-end">Total</th>
              </tr></thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id}>
                    <td className="mono fw-bold">{r.property_id}</td>
                    <td>{r.owner}</td>
                    <td>{r.tax_year}</td>
                    <td>{r.due_date}</td>
                    <td><StatusBadge status={r.payment_status} /></td>
                    <td className="text-end fw-bold">{inr(r.total_amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <ToastZone toasts={toasts} />
    </>
  )
}
