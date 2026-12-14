import React, { useEffect, useState } from 'react'
import api, { inr, errMsg } from '../../api'
import { PageHead, Loader, EmptyState, StatusBadge, useToasts, ToastZone, ConfirmDialog } from '../../components/ui'

const ZONES = ['', 'A', 'B', 'C', 'D']
const STATUSES = ['', 'Paid', 'Pending', 'Overdue']

export default function AdminProperties() {
  const { toasts, push } = useToasts()
  const [data, setData] = useState(null)
  const [q, setQ] = useState('')
  const [zone, setZone] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [view, setView] = useState(null)
  const [genFor, setGenFor] = useState(null)

  const load = () => {
    api.get('/admin/properties', {
      params: { q, zone, status, page, size: 10 },
    }).then((r) => setData(r.data)).catch((e) => push(errMsg(e), 'error'))
  }

  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t) }, [q, zone, status, page])

  const generateRecord = async () => {
    try {
      const { data: r } = await api.post(`/admin/tax-records/generate/${genFor}`)
      push(r.message, 'success'); setGenFor(null); load()
    } catch (e) { push(errMsg(e), 'error') }
  }

  if (!data) return <Loader text="Loading properties…" />

  return (
    <>
      <PageHead title="🏘️ Property Management"
        subtitle="All registered properties with search, filters and pagination." />

      <div className="card p-3 mb-3">
        <div className="row g-2">
          <div className="col-md-5">
            <input className="form-control" placeholder="🔍 Search ID, address, owner, mobile…"
              value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
          </div>
          <div className="col-md-3">
            <select className="form-select" value={zone}
              onChange={(e) => { setZone(e.target.value); setPage(1) }}>
              {ZONES.map((z) => <option key={z} value={z}>{z ? `Zone ${z}` : 'All zones'}</option>)}
            </select>
          </div>
          <div className="col-md-4">
            <select className="form-select" value={status}
              onChange={(e) => { setStatus(e.target.value); setPage(1) }}>
              {STATUSES.map((s) => <option key={s} value={s}>{s || 'All statuses'}</option>)}
            </select>
          </div>
        </div>
      </div>

      {data.items.length === 0 ? (
        <div className="card"><EmptyState icon="🔍" title="No properties match" hint="Adjust search or filters." /></div>
      ) : (
        <div className="card">
          <div className="table-responsive">
            <table className="table table-hover mb-0">
              <thead><tr>
                <th>Property ID</th><th>Owner</th><th>Zone</th><th>Type</th>
                <th className="text-end">Tax Amount</th><th>Due Date</th>
                <th>Status</th><th>Overdue Days</th><th>Actions</th>
              </tr></thead>
              <tbody>
                {data.items.map((p) => (
                  <tr key={p.id}>
                    <td className="mono fw-bold">{p.property_id}</td>
                    <td>
                      <div>{p.owner}</div>
                      <div className="small text-muted">{p.owner_mobile}</div>
                    </td>
                    <td><span className="badge bg-primary-subtle text-primary">{p.zone}</span></td>
                    <td className="small">{p.property_type}</td>
                    <td className="text-end fw-bold">{inr(p.tax_amount)}</td>
                    <td>{p.due_date}</td>
                    <td><StatusBadge status={p.payment_status} /></td>
                    <td>{p.overdue_days > 0
                      ? <span className="badge badge-overdue">{p.overdue_days}d</span>
                      : <span className="text-muted">—</span>}</td>
                    <td className="text-nowrap">
                      <button className="btn btn-sm btn-outline-primary me-1"
                              onClick={() => setView(p)}>View</button>
                      <button className="btn btn-sm btn-outline-success"
                              onClick={() => setGenFor(p.property_id)}>+ Tax Rec</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="card-footer bg-transparent d-flex justify-content-between align-items-center">
            <span className="small text-muted">
              Page {data.page} of {data.pages} · {data.total} properties
            </span>
            <div className="btn-group">
              <button className="btn btn-sm btn-outline-secondary" disabled={page <= 1}
                      onClick={() => setPage(page - 1)}>← Prev</button>
              <button className="btn btn-sm btn-outline-secondary" disabled={page >= data.pages}
                      onClick={() => setPage(page + 1)}>Next →</button>
            </div>
          </div>
        </div>
      )}

      {/* View modal */}
      {view && (
        <div className="modal d-block" style={{ background: 'rgba(15,23,42,.55)' }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content" style={{ borderRadius: 14 }}>
              <div className="modal-header">
                <h5 className="modal-title">🏠 {view.property_id}</h5>
                <button className="btn-close" onClick={() => setView(null)} />
              </div>
              <div className="modal-body">
                {[
                  ['Owner', view.owner], ['Owner ID', view.owner_id], ['Mobile', view.owner_mobile],
                  ['Address', view.address], ['Zone', view.zone], ['Type', view.property_type],
                  ['Tax records', view.record_count], ['Total tax', inr(view.tax_amount)],
                  ['Due date', view.due_date], ['Status', view.payment_status],
                  ['Overdue days', view.overdue_days],
                ].map(([k, v]) => (
                  <div className="d-flex justify-content-between py-1" key={k}
                       style={{ borderBottom: '1px dashed var(--border)' }}>
                    <span className="text-muted small">{k}</span>
                    <strong className="small">{v}</strong>
                  </div>
                ))}
              </div>
              <div className="modal-footer">
                <button className="btn btn-outline-secondary" onClick={() => setView(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog show={!!genFor} title="Generate tax record?"
        message={`Create a new-year tax record for ${genFor} using current tax settings?`}
        confirmText="Generate" onConfirm={generateRecord} onCancel={() => setGenFor(null)} />
      <ToastZone toasts={toasts} />
    </>
  )
}
