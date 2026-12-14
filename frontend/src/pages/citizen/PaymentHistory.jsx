import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { inr, errMsg } from '../../api'
import { PageHead, Loader, EmptyState, StatusBadge, useToasts, ToastZone } from '../../components/ui'

export default function PaymentHistory() {
  const { toasts, push } = useToasts()
  const [rows, setRows] = useState(null)
  const [q, setQ] = useState('')

  useEffect(() => {
    api.get('/payments/history').then((r) => setRows(r.data)).catch((e) => push(errMsg(e), 'error'))
  }, [])

  if (!rows) return <Loader text="Loading payment history…" />
  const filtered = rows.filter((r) =>
    [r.receipt_number, r.transaction_reference, r.property_id, r.payment_mode, r.tax_year]
      .join(' ').toLowerCase().includes(q.toLowerCase()))

  return (
    <>
      <PageHead title="💳 Payment History"
        subtitle="Every recorded payment with transaction reference and receipt number."
        actions={<Link to="/citizen/receipts" className="btn btn-outline-primary">🧾 Receipts</Link>} />

      <div className="card p-3 mb-3">
        <input className="form-control" placeholder="🔍 Search receipt, transaction, property…"
               value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState icon="💳" title="No payments found"
            hint={q ? 'Try a different search.' : 'Make your first payment from the dues page.'}
            action={!q && <Link to="/citizen/dues" className="btn btn-primary btn-sm">View Dues</Link>} />
        </div>
      ) : (
        <div className="card">
          <div className="table-responsive">
            <table className="table table-hover mb-0">
              <thead><tr>
                <th>Date</th><th>Property</th><th>Tax Year</th><th>Receipt</th>
                <th>Transaction</th><th>Mode</th><th>Timing</th>
                <th className="text-end">Amount</th><th>Status</th>
              </tr></thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id}>
                    <td>{r.payment_date}</td>
                    <td className="mono">{r.property_id}</td>
                    <td>{r.tax_year}</td>
                    <td className="mono">{r.receipt_number}</td>
                    <td className="mono small">{r.transaction_reference}</td>
                    <td><span className="badge bg-secondary">{r.payment_mode}</span></td>
                    <td>{r.paid_by_due_date
                      ? <span className="badge badge-paid">On time</span>
                      : <span className="badge badge-overdue">Late</span>}</td>
                    <td className="text-end fw-bold">{inr(r.amount)}</td>
                    <td><StatusBadge status={r.payment_status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="card-footer bg-transparent small text-muted">
            {filtered.length} payment(s) · Total{' '}
            <strong>{inr(filtered.reduce((s, r) => s + r.amount, 0))}</strong>
          </div>
        </div>
      )}
      <ToastZone toasts={toasts} />
    </>
  )
}
