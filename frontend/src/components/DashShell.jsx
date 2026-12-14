import React, { useState } from 'react'
import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth'

/* Sidebar dashboard shell shared by citizen & admin areas */

const citizenLinks = [
  ['/citizen', '📊', 'Dashboard Overview', true],
  ['/citizen/properties', '🏠', 'My Properties'],
  ['/citizen/add-property', '➕', 'Add Property'],
  ['/citizen/calculator', '🧮', 'Tax Calculation'],
  ['/citizen/dues', '⏰', 'Current Tax Dues'],
  ['/citizen/payments', '💳', 'Payment History'],
  ['/citizen/pay', '🛒', 'Make Payment'],
  ['/citizen/receipts', '🧾', 'Digital Receipts'],
  ['/citizen/notifications', '🔔', 'Notifications'],
  ['/citizen/assistant', '🤖', 'AI FAQ Assistant'],
  ['/citizen/profile', '⚙️', 'Profile & Settings'],
]

const adminLinks = [
  ['/admin', '📊', 'Admin Overview', true],
  ['/admin/collections', '💰', 'Total Collections'],
  ['/admin/pending', '⏳', 'Pending Payments'],
  ['/admin/properties', '🏘️', 'Property Management'],
  ['/admin/citizens', '👥', 'Citizen Management'],
  ['/admin/tax-records', '📑', 'Tax Record Management'],
  ['/admin/payments', '💳', 'Payment Management'],
  ['/admin/risk', '🧠', 'AI Risk Prediction'],
  ['/admin/reminders', '🔔', 'Reminder Management'],
  ['/admin/analytics', '📈', 'KPI Analytics'],
  ['/admin/reports', '📄', 'Reports'],
  ['/admin/settings', '⚙️', 'Admin Settings'],
]

export default function DashShell({ children, role }) {
  const { user, logout } = useAuth()
  const nav = useNavigate()
  const loc = useLocation()
  const [open, setOpen] = useState(false)
  const links = role === 'admin' ? adminLinks : citizenLinks

  const doLogout = () => { logout(); nav('/') }
  const close = () => setOpen(false)

  return (
    <div className="dash-shell">
      <div className={`sidebar-overlay ${open ? 'show' : ''}`} onClick={close} />
      <aside className={`dash-sidebar ${open ? 'open' : ''}`}>
        <div className="side-head">
          <div className="side-title">🏠 House Digital Tax</div>
          <div className="side-sub">{role === 'admin' ? 'Administration Portal' : 'Citizen Portal'}</div>
        </div>
        <nav className="py-2">
          {links.map(([to, icon, label, end]) => (
            <NavLink key={to} to={to} end={end} onClick={close}
                     className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}>
              <span>{icon}</span><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="px-4 py-3" style={{ borderTop: '1px solid rgba(255,255,255,.1)' }}>
          <div className="small mb-2" style={{ color: '#94a3b8' }}>
            Signed in as<br /><strong style={{ color: '#e2e8f0' }}>{user?.name}</strong>
          </div>
          <button className="btn btn-sm btn-outline-light w-100" onClick={doLogout}>
            ⏻ Logout
          </button>
        </div>
      </aside>

      <main className="dash-main">
        <div className="dash-topbar">
          <div className="d-flex align-items-center gap-2">
            <button className="btn btn-sm btn-outline-secondary d-lg-none"
                    onClick={() => setOpen(true)} aria-label="Open menu">☰</button>
            <div>
              <div className="fw-bold" style={{ color: 'var(--navy)', fontSize: 15 }}>
                {role === 'admin' ? 'Admin Dashboard' : 'Citizen Dashboard'}
              </div>
              <div className="text-muted" style={{ fontSize: 12.5 }}>
                {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              </div>
            </div>
          </div>
          <div className="d-flex align-items-center gap-2">
            <span className={`badge ${role === 'admin' ? 'bg-dark' : 'bg-primary'}`}>
              {role === 'admin' ? '🛡️ Administrator' : '👤 Citizen'}
            </span>
            <button className="btn btn-sm btn-outline-secondary"
                    onClick={() => {
                      const dark = document.documentElement.getAttribute('data-bs-theme') === 'dark'
                      const next = dark ? 'light' : 'dark'
                      document.documentElement.setAttribute('data-bs-theme', next)
                      localStorage.setItem('tax_theme', next)
                    }}>🌙</button>
          </div>
        </div>
        {children}
      </main>
    </div>
  )
}
