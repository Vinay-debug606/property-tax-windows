import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import api, { inr, errMsg, downloadReceipt } from '../../api'
import { PageHead, Loader, EmptyState, StatusBadge, useToasts, ToastZone, InlineSpinner } from '../../components/ui'

const MODES = ['UPI', 'Debit Card', 'Credit Card', 'Net Banking']
const MODE_ICONS = { 'UPI': '📱', 'Debit Card': '💳', 'Credit Card': '💳', 'Net Banking': '🏦' }

export default function MakePayment() {
  const [params] = useSearchParams()
  const nav = useNavigate()
  const { toasts, push } = useToasts()
  const [dues, setDues] = useState(null)
  const [recordId, setRecordId] = useState(params.get('record') || '')
  const [mode, setMode] = useState('UPI')
  const [step, setStep] = useState(1) // 1 select, 2 summary, 3 result
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)

  useEffect(() => {
    api.get('/tax/dues').then((r) => {
      setDues(r.data)
      const wanted = params.get('record')
      if (wanted && r.data.dues.some((d) => String(d.record_id) === wanted)) {
        setRecordId(wanted); setStep(2)
      }
    }).catch((e) => push(errMsg(e), 'error'))
  }, [])

  const selected = dues?.dues.find((d) => String(d.record_id) === String(recordId))

  const confirmPayment = async () => {
    setBusy(true)
    try {
      const { data } = await api.post('/payments/pay', {
        tax_record_id: Number(recordId), payment_mode: mode,
      })
      setResult(data)
      setStep(3)
      push('Payment successful! Receipt generated.', 'success')
    } catch (e) { push(errMsg(e), 'error') } finally { setBusy(false) }
  }

  if (!dues) return <Loader text="Loading payment options…" />

  return (
    <>
      <PageHead title="🛒 Make Payment"
        subtitle="Simulated payment workflow — no real money is collected and no card details are stored."
        actions={<Link to="/citizen/dues" className="btn btn-outline-secondary">← All dues</Link>} />

      {/* Stepper */}
      <div className="d-flex gap-2 mb-4 flex-wrap">
        {['Select property', 'Payment summary', 'Receipt'].map((s, i) => (
          <div key={s} className={`badge ${step >= i + 1 ? 'bg-primary' : 'bg-secondary'} px-3 py-2`}>
            {i + 1}. {s}
          </div>
        ))}
      </div>

      {step === 1 && (
        <div className="card p-4" style={{ maxWidth: 760 }}>
          <h6 className="mb-3">Select a property with outstanding tax</h6>
          {dues.dues.length === 0 ? (
            <EmptyState icon="🎉" title="Nothing to pay" hint="You have no open tax dues."
              action={<Link to="/citizen" className="btn btn-outline-primary btn-sm">Dashboard</Link>} />
          ) : (
            <div className="list-group">
              {dues.dues.map((d) => (
                <label key={d.record_id}
                  className={`list-group-item list-group-item-action d-flex justify-content-between align-items-center ${String(recordId) === String(d.record_id) ? 'active' : ''}`}>
                  <div className="form-check">
                    <input className="form-check-input me-2" type="radio" name="rec"
                      checked={String(recordId) === String(d.record_id)}
                      onChange={() => setRecordId(d.record_id)} />
                    <span className="fw-semibold">{d.property_id}</span>
                    <span className="ms-2 small">{d.address} · {d.tax_year} · due {d.due_date}</span>
                  </div>
                  <span className="fw-bold">{inr(d.payable_now)}</span>
                </label>
              ))}
            </div>
          )}
          <button className="btn btn-primary mt-3" disabled={!recordId}
                  onClick={() => setStep(2)}>Continue →</button>
        </div>
      )}

      {step === 2 && selected && (
        <div className="row g-4" style={{ maxWidth: 980 }}>
          <div className="col-lg-7">
            <div className="card p-4 h-100">
              <h6 className="mb-3">Payment summary</h6>
              <table className="table table-sm">
                <tbody>
                  <tr><td className="text-muted">Property</td><td className="text-end mono fw-bold">{selected.property_id}</td></tr>
                  <tr><td className="text-muted">Address</td><td className="text-end">{selected.address}</td></tr>
                  <tr><td className="text-muted">Tax year</td><td className="text-end">{selected.tax_year}</td></tr>
                  <tr><td className="text-muted">Due date</td><td className="text-end">{selected.due_date}</td></tr>
                  <tr><td className="text-muted">Base tax</td><td className="text-end">{inr(selected.base_tax)}</td></tr>
                  <tr><td className="text-muted">Rebate</td><td className="text-end">{inr(selected.rebate || 0)}</td></tr>
                  <tr><td className="text-muted">Penalty (overdue)</td><td className="text-end text-danger">{inr(selected.penalty)}</td></tr>
                  <tr><td className="text-muted">Previous dues</td><td className="text-end">{inr(selected.previous_dues)}</td></tr>
                  <tr className="fw-bold fs-6"><td>Total payable</td>
                    <td className="text-end" style={{ color: 'var(--royal)' }}>{inr(selected.payable_now)}</td></tr>
                </tbody>
              </table>

              <h6 className="mt-3 mb-2">Choose demo payment method</h6>
              <div className="row g-2">
                {MODES.map((m) => (
                  <div className="col-6" key={m}>
                    <label className={`card p-3 text-center h-100 ${mode === m ? 'border-primary' : ''}`}
                           style={{ cursor: 'pointer', borderWidth: mode === m ? 2 : 1 }}>
                      <input type="radio" name="mode" className="d-none" checked={mode === m}
                             onChange={() => setMode(m)} />
                      <div style={{ fontSize: 24 }}>{MODE_ICONS[m]}</div>
                      <div className="small fw-semibold mt-1">{m}</div>
                      <div className="tiny text-muted" style={{ fontSize: 11 }}>simulated</div>
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="col-lg-5">
            <div className="card p-4">
              <div className="alert alert-warning small">
                🧪 <strong>Simulated payment.</strong> No card numbers, CVVs or banking
                passwords are collected. The backend verifies and records the transaction.
              </div>
              <div className="d-flex justify-content-between fs-5 fw-bold mb-3">
                <span>Amount</span><span style={{ color: 'var(--royal)' }}>{inr(selected.payable_now)}</span>
              </div>
              <button className="btn btn-teal w-100 py-2 mb-2" disabled={busy} onClick={confirmPayment}>
                {busy ? <><InlineSpinner /> Processing…</> : `Confirm ${mode} Payment`}
              </button>
              <button className="btn btn-outline-secondary w-100" disabled={busy}
                      onClick={() => setStep(1)}>← Back</button>
            </div>
          </div>
        </div>
      )}

      {step === 3 && result && (
        <div className="card p-4 text-center" style={{ maxWidth: 640, margin: '0 auto' }}>
          <div style={{ fontSize: 54 }}>✅</div>
          <h4 className="mt-2">Payment Successful</h4>
          <p className="text-muted small">{result.demo_notice}</p>
          <table className="table table-sm text-start mb-3">
            <tbody>
              <tr><td className="text-muted">Receipt number</td>
                <td className="text-end mono fw-bold">{result.payment.receipt_number}</td></tr>
              <tr><td className="text-muted">Transaction reference</td>
                <td className="text-end mono">{result.payment.transaction_reference}</td></tr>
              <tr><td className="text-muted">Amount paid</td>
                <td className="text-end fw-bold">{inr(result.payment.amount)}</td></tr>
              <tr><td className="text-muted">Mode</td>
                <td className="text-end">{result.payment.payment_mode}</td></tr>
              <tr><td className="text-muted">Date</td>
                <td className="text-end">{result.payment.payment_date}</td></tr>
            </tbody>
          </table>
          <div className="d-flex gap-2 justify-content-center flex-wrap">
            <Link to={`/citizen/receipts?highlight=${result.payment.receipt_number}`}
                  className="btn btn-primary">🧾 View Receipt</Link>
            <button className="btn btn-teal"
              onClick={() => downloadReceipt(result.payment.receipt_number).catch(e => push(errMsg(e), 'error'))}>
              ⬇️ Download PDF
            </button>
            <button className="btn btn-outline-secondary"
              onClick={() => { setStep(1); setRecordId(''); setResult(null) }}>
              Make another payment
            </button>
          </div>
        </div>
      )}
      <ToastZone toasts={toasts} />
    </>
  )
}
