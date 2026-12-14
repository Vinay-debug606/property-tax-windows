import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errMsg } from '../../api'
import { Loader, EmptyState, PageHead, ConfirmDialog, useToasts, ToastZone } from '../../components/ui'

const TYPES = ['Individual House', 'Apartment', 'Residential Building', 'Commercial Property']
const USAGE = ['Residential', 'Commercial', 'Mixed']
const ZONES = ['A', 'B', 'C', 'D']

export function PropertyForm({ initial, onSubmit, busy, submitLabel = 'Save Property' }) {
  const [f, setF] = useState(initial || {
    address: '', city: '', zone: 'A', area: '', property_type: TYPES[0],
    usage_type: 'Residential', registration_date: '',
  })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(f) }}>
      <div className="row">
        <div className="col-md-7 mb-3">
          <label className="form-label">Property address *</label>
          <input className="form-control" required minLength={3} placeholder="House no, street"
            value={f.address} onChange={set('address')} />
        </div>
        <div className="col-md-5 mb-3">
          <label className="form-label">City / Village *</label>
          <input className="form-control" required minLength={2} placeholder="Bengaluru"
            value={f.city} onChange={set('city')} />
        </div>
      </div>
      <div className="row">
        <div className="col-md-3 mb-3">
          <label className="form-label">Ward / Zone *</label>
          <select className="form-select" value={f.zone} onChange={set('zone')}>
            {ZONES.map((z) => <option key={z} value={z}>Zone {z}</option>)}
          </select>
        </div>
        <div className="col-md-3 mb-3">
          <label className="form-label">Area (sq ft) *</label>
          <input className="form-control" type="number" min={1} step="any" required
            placeholder="1200" value={f.area} onChange={set('area')} />
        </div>
        <div className="col-md-3 mb-3">
          <label className="form-label">Property type *</label>
          <select className="form-select" value={f.property_type} onChange={set('property_type')}>
            {TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div className="col-md-3 mb-3">
          <label className="form-label">Usage type *</label>
          <select className="form-select" value={f.usage_type} onChange={set('usage_type')}>
            {USAGE.map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
      </div>
      <div className="mb-3">
        <label className="form-label">Registration date</label>
        <input className="form-control" type="date" value={f.registration_date || ''}
               onChange={set('registration_date')} />
      </div>
      <button className="btn btn-primary" disabled={busy}>
        {busy ? 'Saving…' : submitLabel}
      </button>
    </form>
  )
}

export default function MyProperties() {
  const { toasts, push } = useToasts()
  const [props, setProps] = useState(null)
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(false)
  const [del, setDel] = useState(null)

  const load = () => api.get('/properties').then((r) => setProps(r.data)).catch((e) => push(errMsg(e), 'error'))
  useEffect(() => { load() }, [])

  const update = async (form) => {
    setBusy(true)
    try {
      const payload = {
        ...form,
        zone: form.zone.replace('Zone ', ''),
        area: Number(form.area),
        registration_date: form.registration_date || null,
      }
      await api.put(`/properties/${editing.id}`, payload)
      push('Property updated successfully', 'success')
      setEditing(null); load()
    } catch (e) { push(errMsg(e), 'error') } finally { setBusy(false) }
  }

  const remove = async () => {
    try {
      // Backend keeps records; deletion via admin only — citizens update instead
      push('Contact the administrator to remove a property record.', 'info')
    } finally { setDel(null) }
  }

  if (!props) return <Loader text="Loading your properties…" />

  return (
    <>
      <PageHead title="🏠 My Properties"
        subtitle="Manage your registered properties. Each property has a unique Property ID."
        actions={<Link to="/citizen/add-property" className="btn btn-primary">➕ Add Property</Link>} />

      {props.length === 0 ? (
        <div className="card">
          <EmptyState icon="🏡" title="No properties yet"
            hint="Add your first property to start viewing tax records."
            action={<Link to="/citizen/add-property" className="btn btn-primary">Add Property</Link>} />
        </div>
      ) : (
        <div className="row g-4">
          {props.map((p) => (
            <div className="col-md-6 col-xl-4" key={p.id}>
              <div className="card h-100">
                <div className="card-header d-flex justify-content-between">
                  <span className="mono fw-bold">{p.property_id}</span>
                  <span className="badge bg-primary-subtle text-primary">{p.zone}</span>
                </div>
                <div className="card-body">
                  <h6 className="mb-1">{p.property_type}</h6>
                  <p className="small text-muted mb-2" style={{ lineHeight: 1.6 }}>
                    {p.address}<br />{p.city} · {p.area} sq ft · {p.usage_type}
                  </p>
                  <div className="small text-muted">
                    Registered: {p.registration_date || '—'}
                  </div>
                </div>
                <div className="card-footer bg-transparent d-flex gap-2">
                  <button className="btn btn-sm btn-outline-primary flex-fill"
                          onClick={() => setEditing(p)}>✏️ Edit</button>
                  <Link to={`/citizen/calculator?area=${p.area}&zone=${p.zone}&usage=${p.usage_type}`}
                        className="btn btn-sm btn-outline-teal flex-fill"
                        style={{ borderColor: 'var(--teal)', color: 'var(--teal)' }}>
                    🧮 Calculate
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit modal */}
      {editing && (
        <div className="modal d-block" tabIndex="-1" style={{ background: 'rgba(15,23,42,.55)' }}>
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content" style={{ borderRadius: 14 }}>
              <div className="modal-header">
                <h5 className="modal-title">Edit {editing.property_id}</h5>
                <button className="btn-close" onClick={() => setEditing(null)} />
              </div>
              <div className="modal-body">
                <PropertyForm initial={{ ...editing }}
                              onSubmit={update} busy={busy} submitLabel="Update Property" />
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog show={!!del} title="Remove property?" danger
        message="Property removal is restricted. Please contact the administrator."
        onCancel={() => setDel(null)} onConfirm={remove} />
      <ToastZone toasts={toasts} />
    </>
  )
}
