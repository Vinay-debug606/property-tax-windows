import React, { useEffect, useState } from 'react'
import api, { inr, errMsg } from '../../api'
import { PageHead, Loader, useToasts, ToastZone, StatCard } from '../../components/ui'
import { BarChart, LineChart, PieChart, ROYAL, TEAL } from '../../components/charts'

export default function Collections() {
  const { toasts, push } = useToasts()
  const [monthly, setMonthly] = useState(null)
  const [zones, setZones] = useState(null)
  const [trends, setTrends] = useState(null)
  const [onTime, setOnTime] = useState(null)
  const [kpi, setKpi] = useState(null)

  useEffect(() => {
    Promise.all([
      api.get('/admin/charts/monthly-collections'),
      api.get('/admin/charts/zone-collection'),
      api.get('/admin/charts/monthly-trends'),
      api.get('/admin/charts/ontime-vs-late'),
      api.get('/admin/kpi'),
    ]).then(([a, b, c, d, e]) => {
      setMonthly(a.data); setZones(b.data); setTrends(c.data); setOnTime(d.data); setKpi(e.data)
    }).catch((e) => push(errMsg(e), 'error'))
  }, [])

  if (!monthly) return <Loader text="Loading collection analytics…" />

  const total = monthly.values.reduce((s, v) => s + v, 0)

  return (
    <>
      <PageHead title="💰 Total Collections"
        subtitle="Monthly collection, zone-wise collection and payment trend analytics." />

      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <StatCard label="12-Month Collection" value={inr(total)} icon="💰" tone="stat-green" />
        </div>
        <div className="col-md-4">
          <StatCard label="On-Time Payment Rate" value={`${kpi?.on_time_payment_rate ?? 0}%`}
                    sub={`${kpi?.total_payments ?? 0} payments`} icon="🎯" tone="stat-teal" />
        </div>
        <div className="col-md-4">
          <StatCard label="Online Payment Share" value={`${kpi?.online_payment_share ?? 0}%`}
                    sub="All demo payments are online" icon="🌐" />
        </div>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-6">
          <div className="card p-4 h-100">
            <h6 className="mb-2">A. Monthly Collection Chart (₹)</h6>
            <BarChart labels={monthly.labels} values={monthly.values} label="Collected" color={ROYAL} />
          </div>
        </div>
        <div className="col-lg-6">
          <div className="card p-4 h-100">
            <h6 className="mb-2">E. Zone-Wise Tax Collection (₹)</h6>
            <BarChart labels={zones.labels.map((z) => `Zone ${z}`)} values={zones.values}
                      label="Collected" color={TEAL} />
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="card p-4 h-100">
            <h6 className="mb-2">F. Monthly Payment Trends (amount ₹)</h6>
            <LineChart labels={trends.labels} values={trends.amounts} label="Amount" color={TEAL} />
          </div>
        </div>
        <div className="col-lg-6">
          <div className="card p-4 h-100">
            <h6 className="mb-2">C. On-Time vs Late Payment</h6>
            <PieChart labels={onTime.labels} values={onTime.values} />
          </div>
        </div>
      </div>
      <ToastZone toasts={toasts} />
    </>
  )
}
