import React, { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import api, { inr, errMsg } from '../../api'
import { PageHead, useToasts, ToastZone, InlineSpinner } from '../../components/ui'

const ZONES = ['A', 'B', 'C', 'D']
const USAGE = ['Residential', 'Commercial', 'Mixed']

export default function Calculator() {
  const [params] = useSearchParams()
  const { toasts, push } = useToasts()
  const [settings, setSettings] = useState(null)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [f, setF] = useState({
    area: params.get('area') || 1200,
    zone: (params.get('zone') || 'A'),
    usage_type: params.get('usage') || 'Residential',
    overdue_months: 0,
    previous_dues: 0,
    early_payment: true,
  })

  useEffect(() => {
    api.get('/tax/settings').then((r) => setSettings(r.data)).catch((e) => push(errMsg(e), 'error'))
  }, [])

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const calculate = async (e) => {
    e?.preventDefault()
    setBusy(true); setResult(null)
    try {
      const { data } = await api.post('/tax/calculate', {
        ...f,
        area: Number(f.area),
        zone: f.zone.replace('Zone ', ''),
        overdue_months: Number(f.overdue_months),
        previous_dues: Number(f.previous_dues),
        early_payment: f.early_payment === true || f.early_payment === 'true',
      })
      setResult(data)
    } catch (e2) { push(errMsg(e2), 'error') } finally { setBusy(false) }
  }

  const rows = result && [
    ['Property area', `${result.area} sq ft`],
    ['Rate per sq ft', inr(result.rate_per_sqft)],
    ['Zone factor', `${result.zone} → ${result.zone_factor}`],
    ['Usage factor', `${result.usage_type} → ${result.usage_factor}`],
    ['Base Tax', inr(result.base_tax)],
    [`Rebate (${result.rebate_percentage}%)`, `− ${inr(result.rebate)}`],
    [`Penalty (${result.monthly_penalty_percentage}% × ${result.penalty_months} months)`, `+ ${inr(result.penalty)}`],
    ['Previous dues', `+ ${inr(result.previous_dues)}`],
    ['Total Amount Payable', inr(result.total_amount)],
  ]

  return (
    <>
      <PageHead title="🧮 Tax Calculation"
        subtitle="Full-breakdown property tax calculator using current database settings."
        actions={<Link to="/citizen/dues" className="btn btn-outline-secondary">View actual dues →</Link>} />

      <div className="row g-4">
        <div className="col-lg-5">
          <div className="card p-4">
            <h6 className="mb-3">Property &amp; payment inputs</h6>
            <form onSubmit={calculate}>
              <div className="mb-3">
                <label className="form-label">Area (sq ft) *</label>
                <input className="form-control" type="number" min="1" step="any" required
                       value={f.area} onChange={set('area')} />
              </div>
              <div className="row">
                <div className="col-6 mb-3">
                  <label className="form-label">Zone *</label>
                  <select className="form-select" value={f.zone} onChange={set('zone')}>
                    {ZONES.map((z) => <option key={z}>{z}</option>)}
                  </select>
                </div>
                <div className="col-6 mb-3">
                  <label className="form-label">Usage type *</label>
                  <select className="form-select" value={f.usage_type} onChange={set('usage_type')}>
                    {USAGE.map((u) => <option key={u}>{u}</option>)}
                  </select>
                </div>
              </div>
              <div className="row">
                <div className="col-6 mb-3">
                  <label className="form-label">Overdue months</label>
                  <input className="form-control" type="number" min="0" max="60"
                         value={f.overdue_months} onChange={set('overdue_months')} />
                </div>
                <div className="col-6 mb-3">
                  <label className="form-label">Previous dues (₹)</label>
                  <input className="form-control" type="number" min="0" step="any"
                         value={f.previous_dues} onChange={set('previous_dues')} />
                </div>
              </div>
              <div className="form-check mb-3">
                <input className="form-check-input" type="checkbox" id="early"
                  checked={f.early_payment === true || f.early_payment === 'true'}
                  onChange={(e) => setF({ ...f, early_payment: e.target.checked })} />
                <label className="form-check-label small" htmlFor="early">
                  Paying on or before due date (apply early-payment rebate)
                </label>
              </div>
              <button className="btn btn-primary w-100" disabled={busy}>
                {busy ? <><InlineSpinner /> Calculating…</> : 'Calculate Tax'}
              </button>
            </form>

            {settings && (
              <div className="alert alert-light small mt-3 mb-0 border">
                <strong>Current settings:</strong> ₹{settings.rate_per_sqft}/sq ft ·
                rebate {settings.rebate_percentage}% · penalty {settings.monthly_penalty_percentage}%/month
                (cap {settings.penalty_cap_months} months)
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-7">
          {!result && (
            <div className="card p-5 text-center text-muted" style={{ minHeight: 320 }}>
              <div style={{ fontSize: 46 }}>🧾</div>
              <h5 className="mt-2">Your tax breakdown will appear here</h5>
              <p className="small">Fill the inputs and click <strong>Calculate Tax</strong>.</p>
            </div>
          )}
          {result && (
            <div className="card overflow-hidden">
              <div className="p-4" style={{ background: 'linear-gradient(120deg,#102a43,#1d4ed8)', color: '#fff' }}>
                <div className="small" style={{ color: '#cbd5e1' }}>TOTAL AMOUNT PAYABLE</div>
                <div style={{ fontSize: '2.2rem', fontWeight: 800 }}>{inr(result.total_amount)}</div>
                <div className="small" style={{ color: '#cbd5e1' }}>
                  {result.early_payment ? '✅ Early payment — rebate applied' : '⚠️ Late payment — penalty applied'}
                </div>
              </div>
              <div className="card-body p-0">
                <table className="table mb-0">
                  <tbody>
                    {rows.map(([k, v], i) => (
                      <tr key={k} className={i >= 4 ? '' : ''}>
                        <td className={i === 8 ? 'fw-bold' : 'text-muted'}>{k}</td>
                        <td className={`text-end ${i === 8 ? 'fw-bold fs-5' : 'fw-semibold'}`}
                            style={i === 8 ? { color: 'var(--royal)' } : {}}>
                          {v}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="card-footer bg-transparent">
                <div className="alert alert-warning small mb-2">
                  ⚠️ {result.disclaimer}
                </div>
                <Link to="/citizen/dues" className="btn btn-primary btn-sm">Check actual dues →</Link>
              </div>
            </div>
          )}
        </div>
      </div>
      <ToastZone toasts={toasts} />
    </>
  )
}
