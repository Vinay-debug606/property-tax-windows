import React, { useEffect, useState } from 'react'
import api, { inr, errMsg } from '../../api'
import { PageHead, Loader, EmptyState, useToasts, ToastZone, ConfirmDialog } from '../../components/ui'

export default function Citizens() {
  const { toasts, push } = useToasts()
  const [rows, setRows] = useState(null)
  const [q, setQ] = useState('')
  const [del, setDel] = useState(null)
  const [edit, setEdit] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = () => api.get('/admin/citizens', { params: { q } })
    .then((r) => setRows(r.data)).catch((e) => push(errMsg(e), 'error'))

  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t) }, [q])

  const remove = async () => {
    try {
      await api.delete(`/admin/citizens/${del.id}`)
      push('Citizen removed (with related records)', 'success'); setDel(null); load()
    } catch (e) { push(errMsg(e), 'error') }
  }

  const saveEdit = async () => {
    setBusy(true)
    try {
      await api.put(`/admin/citizens/${edit.id}`, {
        name: edit.name, mobile: edit.mobile, email: edit.email, address: edit.address || '',
      })
      push('Citizen updated', 'success'); setEdit(null); load()
    } catch (e) { push(errMsg(e), 'error') } finally { setBusy(false) }
  }

  if (!rows) return <Loader text="Loading citizens…" />

  return (
    <>
      <PageHead title="👥 Citizen Management"
        subtitle="Registered citizen accounts with their properties and payment totals."
        actions={<input className="form-control" style={{ maxWidth: 280 }}
          placeholder="🔍 Search name, email, mobile…" value={q}
          onChange={(e) => setQ(e.target.value)} />} />

      {rows.length === 0 ? (
        <div className="card"><EmptyState icon="👥" title="No citizens found" /></div>
      ) : (
        <div className="card">
          <div className="table-responsive">
            <table className="table table-hover mb-0">
              <thead><tr>
                <th>#</th><th>Name</th><th>Mobile</th><th>Email</th>
                <th>Properties</th><th className="text-end">Total Paid</th>
                <th>Joined</th><th>Actions</th>
              </tr></thead>
              <tbody>
                {rows.map((u, i) => (
                  <tr key={u.id}>
                    <td>{i + 1}</td>
                    <td className="fw-semibold">{u.name}</td>
                    <td className="mono">{u.mobile}</td>
                    <td className="small">{u.email}</td>
                    <td><span className="badge bg-primary-subtle text-primary">{u.properties}</span></td>
                    <td className="text-end fw-bold">{inr(u.total_paid)}</td>
                    <td className="small">{u.created_at}</td>
                    <td className="text-nowrap">
                      <button className="btn btn-sm btn-outline-primary me-1"
                              onClick={() => setEdit({ ...u })}>Edit</button>
                      <button className="btn btn-sm btn-outline-danger"
                              onClick={() => setDel(u)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="card-footer bg-transparent small text-muted">
            {rows.length} citizen(s) · synthetic demonstration accounts only
          </div>
        </div>
      )}

      {edit && (
        <div className="modal d-block" style={{ background: 'rgba(15,23,42,.55)' }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content" style={{ borderRadius: 14 }}>
              <div className="modal-header">
                <h5 className="modal-title">Edit citizen #{edit.id}</h5>
                <button className="btn-close" onClick={() => setEdit(null)} />
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Name</label>
                  <input className="form-control" value={edit.name}
                         onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
                </div>
                <div className="row">
                  <div className="col-6 mb-3">
                    <label className="form-label">Mobile</label>
                    <input className="form-control" value={edit.mobile}
                           onChange={(e) => setEdit({ ...edit, mobile: e.target.value })} />
                  </div>
                  <div className="col-6 mb-3">
                    <label className="form-label">Email</label>
                    <input className="form-control" value={edit.email}
                           onChange={(e) => setEdit({ ...edit, email: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-outline-secondary" onClick={() => setEdit(null)}>Cancel</button>
                <button className="btn btn-primary" disabled={busy} onClick={saveEdit}>
                  {busy ? 'Saving…' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog show={!!del} danger title="Delete citizen?"
        message={`This will permanently remove ${del?.name} and all related properties, tax records and payments.`}
        confirmText="Delete permanently" onConfirm={remove} onCancel={() => setDel(null)} />
      <ToastZone toasts={toasts} />
    </>
  )
}
