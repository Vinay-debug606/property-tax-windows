import React from 'react'
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, PointElement,
  LineElement, ArcElement, Tooltip, Legend, Filler,
} from 'chart.js'
import { Bar, Pie, Line, Doughnut } from 'react-chartjs-2'

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement,
  ArcElement, Tooltip, Legend, Filler)

export const GRID = { color: 'rgba(100,116,139,.15)' }
export const NAVY = '#102A43'
export const ROYAL = '#2563EB'
export const TEAL = '#0D9488'
export const AMBER = '#D97706'
export const RED = '#DC2626'
export const GREEN = '#16A34A'

export const PALETTE = [ROYAL, TEAL, AMBER, RED, GREEN, '#7C3AED', '#0EA5E9', '#F59E0B']

const baseOpts = (title) => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { labels: { boxWidth: 14, font: { size: 12 } } },
    title: title ? { display: true, text: title, font: { size: 14, weight: '700' }, color: NAVY } : undefined,
    tooltip: { callbacks: { label: (c) => ` ${c.dataset?.label ? c.dataset.label + ': ' : ''}${typeof c.raw === 'number' ? c.raw.toLocaleString('en-IN') : c.raw}` } },
  },
  scales: {
    x: { ticks: { font: { size: 11 } }, grid: { display: false } },
    y: { ticks: { font: { size: 11 } }, grid: GRID, beginAtZero: true },
  },
})

export function ChartBox({ children, height = 300 }) {
  return <div className="chart-box" style={{ height }}>{children}</div>
}

export function BarChart({ labels, values, label = 'Value', title, color = ROYAL }) {
  return (
    <ChartBox>
      <Bar options={baseOpts(title)} data={{
        labels,
        datasets: [{ label, data: values, backgroundColor: color, borderRadius: 6, maxBarThickness: 34 }],
      }} />
    </ChartBox>
  )
}

export function LineChart({ labels, values, label = 'Value', title, color = TEAL, fill = true }) {
  return (
    <ChartBox>
      <Line options={{
        ...baseOpts(title),
        elements: { line: { tension: .35, borderWidth: 2.5 }, point: { radius: 3, hoverRadius: 5 } },
      }} data={{
        labels,
        datasets: [{
          label, data: values, borderColor: color, backgroundColor: fill
            ? `${color}22` : 'transparent', fill, tension: .35,
        }],
      }} />
    </ChartBox>
  )
}

export function PieChart({ labels, values, title, doughnut = true }) {
  const opts = { ...baseOpts(title), scales: undefined, plugins: { ...baseOpts().plugins, legend: { position: 'bottom', labels: { boxWidth: 13, font: { size: 12 } } } } }
  const data = {
    labels,
    datasets: [{ data: values, backgroundColor: PALETTE, borderWidth: 2, borderColor: '#fff' }],
  }
  return <ChartBox>{doughnut ? <Doughnut options={opts} data={data} /> : <Pie options={opts} data={data} />}</ChartBox>
}
