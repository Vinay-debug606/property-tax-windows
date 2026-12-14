import React, { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'

const publicLinks = [
  ['/', 'Home'], ['/about', 'About'], ['/how-it-works', 'How It Works'],
  ['/features', 'Features'], ['/tax-info', 'Tax Information'],
  ['/ai-assistance', 'AI Assistance'], ['/faq', 'FAQ'], ['/contact', 'Contact'],
]

export function Navbar() {
  const { user, logout } = useAuth()
  const nav = useNavigate()
  const [dark, setDark] = useState(() => localStorage.getItem('tax_theme') === 'dark')

  const toggleDark = () => {
    const next = !dark
    setDark(next)
    localStorage.setItem('tax_theme', next ? 'dark' : 'light')
    document.documentElement.setAttribute('data-bs-theme', next ? 'dark' : 'light')
  }

  const doLogout = () => { logout(); nav('/') }

  return (
    <>
      <div className="demo-strip">
        🎓 ACADEMIC CSP DEMONSTRATION PLATFORM — not an official municipal payment portal. No real payments are processed.
      </div>
      <nav className="navbar navbar-expand-lg app-navbar sticky-top">
        <div className="container">
          <Link className="navbar-brand d-flex align-items-center gap-2 fw-bold" to="/">
            <span className="navbar-brand-mark">HT</span>
            <span style={{ color: 'var(--navy)', fontSize: 16 }}>
              House Digital <span style={{ color: 'var(--royal)' }}>Tax Collection</span>
            </span>
          </Link>
          <button className="navbar-toggler" type="button" data-bs-toggle="collapse"
                  data-bs-target="#mainNav" aria-label="Toggle navigation">
            <span className="navbar-toggler-icon" />
          </button>
          <div className="collapse navbar-collapse" id="mainNav">
            <ul className="navbar-nav ms-auto align-items-lg-center gap-lg-1">
              {publicLinks.map(([to, label]) => (
                <li className="nav-item" key={to}>
                  <NavLink end className="nav-link" to={to}>{label}</NavLink>
                </li>
              ))}
              <li className="nav-item mx-lg-1">
                <button className="btn btn-sm btn-outline-secondary" onClick={toggleDark}
                        title="Toggle dark mode">
                  {dark ? '☀️' : '🌙'}
                </button>
              </li>
              {!user && (
                <>
                  <li className="nav-item ms-lg-2">
                    <Link className="btn btn-sm btn-outline-primary" to="/login">Login</Link>
                  </li>
                  <li className="nav-item ms-lg-2">
                    <Link className="btn btn-sm btn-primary" to="/register">Get Started</Link>
                  </li>
                  <li className="nav-item ms-lg-2">
                    <Link className="btn btn-sm btn-navy" to="/admin-login">Admin</Link>
                  </li>
                </>
              )}
              {user && (
                <li className="nav-item dropdown ms-lg-2">
                  <a className="btn btn-sm btn-primary dropdown-toggle" href="#!"
                     data-bs-toggle="dropdown" role="button">
                    {user.name?.split(' ')[0]} · {user.role === 'admin' ? 'Admin' : 'Citizen'}
                  </a>
                  <ul className="dropdown-menu dropdown-menu-end">
                    <li>
                      <Link className="dropdown-item" to={user.role === 'admin' ? '/admin' : '/citizen'}>
                        {user.role === 'admin' ? 'Admin Dashboard' : 'My Dashboard'}
                      </Link>
                    </li>
                    <li><hr className="dropdown-divider" /></li>
                    <li><button className="dropdown-item" onClick={doLogout}>Logout</button></li>
                  </ul>
                </li>
              )}
            </ul>
          </div>
        </div>
      </nav>
    </>
  )
}

export function Footer() {
  return (
    <footer className="app-footer">
      <div className="container">
        <div className="row g-4">
          <div className="col-lg-4">
            <div className="d-flex align-items-center gap-2 mb-2">
              <span className="navbar-brand-mark">HT</span>
              <strong style={{ color: '#fff' }}>House Digital Tax Collection</strong>
            </div>
            <p style={{ fontSize: 14, lineHeight: 1.7 }}>
              AI-powered digital property tax management platform developed as a
              Community Social Project (CSP) for academic evaluation.
            </p>
            <p style={{ fontSize: 13 }}>
              <strong style={{ color: '#cbd5e1' }}>College:</strong> To be supplied by project team<br />
              <strong style={{ color: '#cbd5e1' }}>Department:</strong> To be supplied by project team<br />
              <strong style={{ color: '#cbd5e1' }}>Project Team:</strong> To be supplied by project team
            </p>
          </div>
          <div className="col-6 col-lg-2">
            <h6>Platform</h6>
            <Link to="/about">About the Project</Link>
            <Link to="/how-it-works">How It Works</Link>
            <Link to="/features">Features</Link>
            <Link to="/tax-info">Tax Information</Link>
          </div>
          <div className="col-6 col-lg-2">
            <h6>AI &amp; Help</h6>
            <Link to="/ai-assistance">AI Assistance</Link>
            <Link to="/faq">FAQ</Link>
            <Link to="/contact">Contact / Feedback</Link>
            <Link to="/community-impact">Community Impact</Link>
          </div>
          <div className="col-6 col-lg-2">
            <h6>Access</h6>
            <Link to="/login">Citizen Login</Link>
            <Link to="/register">Registration</Link>
            <Link to="/admin-login">Admin Login</Link>
          </div>
          <div className="col-6 col-lg-2">
            <h6>Contact</h6>
            <a href="mailto:csp.demo@gec.ac.in">csp.demo@gec.ac.in</a>
            <a href="tel:+919000000000">+91 90000 00000</a>
            <span style={{ fontSize: 14, display: 'block', padding: '4px 0' }}>
              Bengaluru, Karnataka
            </span>
          </div>
        </div>
        <div className="footer-disclaimer">
          © {new Date().getFullYear()} House Digital Tax Collection — Community Social Project.
          <strong> This is an academic CSP demonstration platform and NOT an officially authorised
          municipal payment portal.</strong> Tax rates shown are illustrative demo assumptions and
          may not reflect actual government tax assessments.
        </div>
      </div>
    </footer>
  )
}
