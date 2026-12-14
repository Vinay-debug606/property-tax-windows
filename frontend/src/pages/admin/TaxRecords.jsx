import React, { useEffect, useState } from 'react'
import api, { inr, errMsg } from '../../api'
import { PageHead, Loader, EmptyState, StatusBadge, useToasts, ToastZone } from '../../components/ui'

export default function TaxRecords() {
  const { toasts, push } = useToasts()
  const [rows, setRows] = useState(null)
  const [status, setStatus] = useState('')
  const [edit, setEdit] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = () => api.get('/admin/tax-records', { params: { status } })
    .then((r) => setRows(r.data)).catch((e) => push(errMsg(e), 'error'))

  useEffect(() => { load() }, [status])

  const save = async () => {
    setBusy(true)
    try {
      await api.put(`/admin/tax-records/${edit.id}`, {
        due_date: edit.due_date, payment_status: edit.payment_status,
        previous_dues: Number(edit.previous_dues),
      })
      push('Tax record updated', 'success'); setEdit(null); load()
    } catch (e) { push(errMsg(e), 'error') } finally { setBusy(false) }
  }

  if (!rows) return <Loader text="Loading tax records…" />

  return (
    <>
      <PageHead title="📑 Tax Record Management"
        subtitle="Update due dates, statuses and carried-forward previous dues."
        actions={
          <select className="form-select" style={{ width: 200 }} value={status}
                  onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            <option>Paid</option><option>Pending</option><option>Overdue</option>
          </select>} />

      {rows.length === 0 ? (
        <div className="card"><EmptyState icon="📑" title="No records" /></div>
      ) : (
        <div className="card">
          <div className="table-responsive">
            <table className="table table-hover mb-0">
              <thead><tr>
                <th>Property</th><th>Owner</th><th>Tax Year</th>
                <th className="text-end">Base</th><th className="text-end">Rebate</th>
                <th className="text-end">Penalty</th><th className="text-end">Prev. Dues</th>
                <th className="text-end">Total</th><th>Due Date</th><th>Status</th><th />
              </tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="mono fw-bold">{r.property_id}</td>
                    <td className="small">{r.owner}</td>
                    <td>{r.tax_year}</td>
                    <td className="text-end">{inr(r.base_tax)}</td>
                    <td className="text-end text-success">{inr(r.rebate)}</td>
                    <td className="text-end text-danger">{inr(r.penalty)}</td>
                    <td className="text-end">{inr(r.previous_dues)}</td>
                    <td className="text-end fw-bold">{inr(r.total_amount)}</td>
                    <td>{r.due_date}</td>
                    <td><StatusBadge status={r.payment_status} /></td>
                    <td>
                      <button className="btn btn-sm btn-outline-primary"
                              onClick={() => setEdit({ ...r })}>Update</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {edit && (
        <div className="modal d-block" style={{ background: 'rgba(15,23,42,.55)' }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content" style={{ borderRadius: 14 }}>
              <div className="modal-header">
                <h5 className="modal-title">Update record · {edit.property_id} · {edit.tax_year}</h5>
                <button className="btn-close" onClick={() => setEdit(null)} />
              </div>
              <div className="modal-body">
                <div className="row">
                  <div className="col-6 mb-3">
                    <label className="form-label">Due date</label>
                    <input className="form-control" type="date" value={edit.due_date}
                           onChange={(e) => setEdit({ ...edit, due_date: e.target.value })} />
                  </div>
                  <div className="col-6 mb-3">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={edit.payment_status}
                            onChange={(e) => setEdit({ ...edit, payment_status: e.target.value })}>
                      <option>Pending</option><option>Overdue</option>
                    </select>
                  </div>
                </div>
                <div className="mb-2">
                  <label className="form-label">Previous dues (₹)</label>
                  <input className="form-control" type="number" min="0" step="any"
                         value={edit.previous_dues}
                         onChange={(e) => setEdit({ ...edit, previous_dues: e.target.value })} />
                </div>
                <div className="alert alert-warning small mb-0">
                  Paid status is only set by the verified payment workflow.
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-outline-secondary" onClick={() => setEdit(null)}>Cancel</button>
                <button className="btn btn-primary" disabled={busy} onClick={save}>
                  {busy ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      <ToastZone toasts={toasts} />
    </>
  )
}
