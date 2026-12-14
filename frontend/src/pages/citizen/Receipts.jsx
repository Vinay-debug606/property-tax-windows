import React, { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import api, { inr, errMsg, downloadReceipt } from '../../api'
import { PageHead, Loader, EmptyState, StatusBadge, useToasts, ToastZone } from '../../components/ui'

/* Digital receipts: list + full receipt view + print + PDF download */
export default function Receipts() {
  const [params] = useSearchParams()
  const { toasts, push } = useToasts()
  const [rows, setRows] = useState(null)
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    api.get('/receipts').then((r) => setRows(r.data)).catch((e) => push(errMsg(e), 'error'))
      .finally(() => setLoading(false))
  }

  const openDetail = async (receiptNumber) => {
    try {
      const { data } = await api.get(`/receipts/${receiptNumber}`)
      setDetail(data)
    } catch (e) { push(errMsg(e), 'error') }
  }

  useEffect(() => {
    load()
    const hl = params.get('highlight')
    if (hl) openDetail(hl)
  }, [])

  if (loading) return <Loader text="Loading receipts…" />

  return (
    <>
      <PageHead title="🧾 Digital Receipts"
        subtitle="Receipts generated from verified database records. Download as PDF or print."
        actions={<button className="btn btn-outline-secondary" onClick={() => setDetail(null)}>
          {detail ? '← Back to list' : '↻ Refresh'}</button>} />

      {detail ? (
        <ReceiptView d={detail} onBack={() => setDetail(null)} />
      ) : (
        !rows || rows.length === 0 ? (
          <div className="card">
            <EmptyState icon="🧾" title="No receipts yet"
              hint="Receipts appear after you make a successful payment."
              action={<Link to="/citizen/dues" className="btn btn-primary btn-sm">Make a payment</Link>} />
          </div>
        ) : (
          <div className="card">
            <div className="table-responsive">
              <table className="table table-hover mb-0">
                <thead><tr>
                  <th>Receipt No</th><th>Date</th><th>Property</th><th>Address</th>
                  <th>Tax Year</th><th>Mode</th><th className="text-end">Amount</th>
                  <th>Status</th><th>Actions</th>
                </tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.receipt_number}>
                      <td className="mono fw-bold">{r.receipt_number}</td>
                      <td>{r.payment_date}</td>
                      <td className="mono">{r.property_id}</td>
                      <td className="small">{r.address}</td>
                      <td>{r.tax_year}</td>
                      <td><span className="badge bg-secondary">{r.payment_mode}</span></td>
                      <td className="text-end fw-bold">{inr(r.amount)}</td>
                      <td><StatusBadge status={r.status} /></td>
                      <td className="text-nowrap">
                        <button className="btn btn-sm btn-outline-primary me-1"
                                onClick={() => openDetail(r.receipt_number)}>View</button>
                        <button className="btn btn-sm btn-outline-secondary me-1"
                          onClick={() => openDetail(r.receipt_number)}>View to print</button>
                        <button className="btn btn-sm btn-teal"
                          onClick={() => downloadReceipt(r.receipt_number).catch(e => push(errMsg(e), 'error'))}>
                          PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}
      <ToastZone toasts={toasts} />
    </>
  )
}

function ReceiptView({ d, onBack }) {
  return (
    <div>
      <div className="d-flex gap-2 mb-3 no-print flex-wrap">
        <button className="btn btn-outline-secondary btn-sm" onClick={onBack}>← List</button>
        <button className="btn btn-outline-secondary btn-sm" onClick={() => window.print()}>
          🖨 Print Receipt
        </button>
        <button className="btn btn-teal btn-sm" onClick={() => downloadReceipt(d.receipt_number)}>⬇️ Download PDF</button>
      </div>

      <div className="receipt-view">
        <div className="receipt-demo-banner mb-4">
          {d.demo_notice}
        </div>
        <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
          <div>
            <h4 className="mb-0" style={{ color: '#102a43' }}>{d.platform}</h4>
            <div className="text-muted small">Digital Property Tax Payment Receipt</div>
          </div>
          <div className="text-end">
            <div className="fw-bold" style={{ color: '#2563eb' }}>{d.receipt_number}</div>
            <div className="small text-muted mono">{d.transaction_reference}</div>
          </div>
        </div>
        <hr />
        <div className="row g-3 mb-4" style={{ fontSize: 14 }}>
          {[
            ['Property ID', d.property_id], ['Tax Year', d.tax_year],
            ['Owner', d.owner_name], ['Payment Date', d.payment_date],
            ['Property Address', d.property_address], ['Payment Mode', d.payment_mode],
            ['Payment Status', d.payment_status],
          ].map(([k, v]) => (
            <div className="col-sm-6" key={k}>
              <div className="text-muted" style={{ fontSize: 12 }}>{k}</div>
              <div className="fw-semibold">{v}</div>
            </div>
          ))}
        </div>
        <table className="table table-bordered" style={{ fontSize: 14 }}>
          <thead>
            <tr style={{ background: '#102a43', color: '#fff' }}>
              <th>Component</th><th className="text-end">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>Base Tax</td><td className="text-end">{inr(d.base_tax)}</td></tr>
            <tr><td>Less: Rebate</td><td className="text-end">− {inr(d.rebate)}</td></tr>
            <tr><td>Add: Late Payment Penalty</td><td className="text-end">+ {inr(d.penalty)}</td></tr>
            <tr><td>Add: Previous Dues</td><td className="text-end">+ {inr(d.previous_dues)}</td></tr>
            <tr className="fw-bold" style={{ background: '#ecfdf5' }}>
              <td>TOTAL AMOUNT PAID</td>
              <td className="text-end" style={{ color: '#065f46', fontSize: 17 }}>{inr(d.total_amount)}</td>
            </tr>
          </tbody>
        </table>
        <p className="text-muted small mt-3 mb-0" style={{ fontSize: 12 }}>
          This receipt was generated automatically from verified database records of an
          academic Community Social Project demonstration platform. It is NOT an official
          government receipt and carries no legal value for municipal tax purposes.
        </p>
      </div>
    </div>
  )
}
