import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import api, { errMsg } from '../../api'
import { PageHead, useToasts, ToastZone } from '../../components/ui'
import { PropertyForm } from './Properties'

export default function AddProperty() {
  const nav = useNavigate()
  const { toasts, push } = useToasts()
  const [busy, setBusy] = useState(false)

  const submit = async (form) => {
    setBusy(true)
    try {
      const payload = {
        ...form,
        zone: form.zone.replace('Zone ', ''),
        area: Number(form.area),
        registration_date: form.registration_date || null,
      }
      const { data } = await api.post('/properties', payload)
      push(`Property ${data.property.property_id} added successfully!`, 'success')
      nav('/citizen/properties')
    } catch (e) { push(errMsg(e), 'error') } finally { setBusy(false) }
  }

  return (
    <>
      <PageHead title="➕ Add Property"
        subtitle="Enter your property details. A unique Property ID will be generated automatically."
        actions={<Link to="/citizen/properties" className="btn btn-outline-secondary">← Back to list</Link>} />
      <div className="card p-4" style={{ maxWidth: 860 }}>
        <PropertyForm onSubmit={submit} busy={busy} submitLabel="Add Property" />
        <div className="alert alert-info small mt-3 mb-0">
          ℹ️ Zone and usage factors are illustrative and configurable in tax settings.
        </div>
      </div>
      <ToastZone toasts={toasts} />
    </>
  )
}
