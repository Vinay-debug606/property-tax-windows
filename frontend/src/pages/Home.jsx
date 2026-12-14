import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api'

/* ---------- Hero illustration (inline SVG - no external assets) ---------- */
function HeroArt() {
  return (
    <svg viewBox="0 0 520 380" width="100%" role="img"
         aria-label="Digital tax collection illustration" style={{ maxWidth: 520 }}>
      <defs>
        <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2563EB" />
          <stop offset="1" stopColor="#0D9488" />
        </linearGradient>
      </defs>
      {/* phone */}
      <rect x="160" y="30" width="200" height="330" rx="22" fill="#0b1f36" stroke="#334155" strokeWidth="3" />
      <rect x="172" y="52" width="176" height="286" rx="10" fill="#F4F7FB" />
      <rect x="172" y="52" width="176" height="44" rx="10" fill="url(#g1)" />
      <text x="186" y="80" fill="#fff" fontSize="13" fontWeight="700" fontFamily="Segoe UI">💰 Tax Portal</text>
      <rect x="186" y="110" width="148" height="52" rx="8" fill="#fff" stroke="#E2E8F0" />
      <text x="196" y="130" fill="#64748B" fontSize="10" fontFamily="Segoe UI">TAX DUE 2025-26</text>
      <text x="196" y="150" fill="#102A43" fontSize="17" fontWeight="800" fontFamily="Segoe UI">₹3,816</text>
      <rect x="186" y="172" width="148" height="30" rx="7" fill="#2563EB" />
      <text x="224" y="192" fill="#fff" fontSize="12" fontWeight="700" fontFamily="Segoe UI">Pay Now</text>
      <rect x="186" y="212" width="70" height="58" rx="8" fill="#ECFDF5" stroke="#A7F3D0" />
      <rect x="264" y="212" width="70" height="58" rx="8" fill="#EFF6FF" stroke="#BFDBFE" />
      <text x="198" y="236" fontSize="16" fontFamily="Segoe UI">📊</text>
      <text x="198" y="258" fill="#0F766E" fontSize="9" fontWeight="700" fontFamily="Segoe UI">PAID</text>
      <text x="276" y="236" fontSize="16" fontFamily="Segoe UI">🧾</text>
      <text x="276" y="258" fill="#1D4ED8" fontSize="9" fontWeight="700" fontFamily="Segoe UI">RECEIPT</text>
      <rect x="186" y="280" width="148" height="44" rx="8" fill="#fff" stroke="#E2E8F0" />
      <circle cx="204" cy="302" r="10" fill="#0D9488" />
      <text x="200" y="306" fill="#fff" fontSize="11" fontWeight="800" fontFamily="Segoe UI">AI</text>
      <text x="222" y="299" fill="#102A43" fontSize="10" fontWeight="700" fontFamily="Segoe UI">Due in 12 days</text>
      <text x="222" y="314" fill="#64748B" fontSize="9" fontFamily="Segoe UI">Reminder scheduled</text>
      {/* floating cards */}
      <g>
        <rect x="20" y="90" width="130" height="64" rx="12" fill="#fff" stroke="#E2E8F0" strokeWidth="2" />
        <text x="34" y="114" fill="#64748B" fontSize="10" fontWeight="600" fontFamily="Segoe UI">COLLECTED</text>
        <text x="34" y="138" fill="#0D9488" fontSize="18" fontWeight="800" fontFamily="Segoe UI">₹2.34L</text>
      </g>
      <g>
        <rect x="376" y="150" width="130" height="64" rx="12" fill="#fff" stroke="#E2E8F0" strokeWidth="2" />
        <text x="390" y="174" fill="#64748B" fontSize="10" fontWeight="600" fontFamily="Segoe UI">ON-TIME RATE</text>
        <text x="390" y="198" fill="#2563EB" fontSize="18" fontWeight="800" fontFamily="Segoe UI">70.6%</text>
      </g>
      <g>
        <rect x="30" y="240" width="124" height="58" rx="12" fill="#fff" stroke="#E2E8F0" strokeWidth="2" />
        <text x="44" y="264" fill="#64748B" fontSize="10" fontWeight="600" fontFamily="Segoe UI">AI RISK</text>
        <rect x="44" y="272" width="54" height="16" rx="8" fill="#FEE2E2" />
        <text x="51" y="284" fill="#B91C1C" fontSize="10" fontWeight="700" fontFamily="Segoe UI">HIGH</text>
      </g>
      <g>
        <rect x="384" y="60" width="118" height="56" rx="12" fill="#fff" stroke="#E2E8F0" strokeWidth="2" />
        <text x="398" y="84" fill="#64748B" fontSize="10" fontWeight="600" fontFamily="Segoe UI">RECEIPT PDF</text>
        <text x="398" y="104" fill="#102A43" fontSize="12" fontWeight="800" fontFamily="Segoe UI">RCP-2026 ✓</text>
      </g>
    </svg>
  )
}

const keyFeatures = [
  ['🌐', 'Online Tax Information', 'View your properties, dues and complete tax breakdown anytime, anywhere.'],
  ['🧮', 'Digital Tax Calculation', 'Instant calculator with area, zone factor, rebate and penalty breakdown.'],
  ['💳', 'Online Payment Workflow', 'Simulated UPI, card and net-banking payment flow with backend verification.'],
  ['🧾', 'Instant Digital Receipts', 'Verified PDF receipts generated from database records in one click.'],
  ['🔔', 'AI-Powered Reminders', 'Risk-aware reminders for upcoming, due-today and overdue payments.'],
  ['🤖', 'AI FAQ Assistant', 'TF-IDF chatbot answering 25+ verified frequently asked questions.'],
  ['📈', 'Administrative Analytics', 'Charts, KPIs and collection trends for administrators.'],
  ['🛡️', 'Secure Role-Based Access', 'Hashed passwords, protected routes and ownership checks.'],
]

const steps = [
  ['Register', 'Create your citizen account with mobile number and email.'],
  ['Add Property', 'Enter address, zone, area and property type to get a unique Property ID.'],
  ['View Tax Dues', 'See computed tax with full breakdown and due dates.'],
  ['Make Payment', 'Choose a demo payment method and confirm the simulated payment.'],
  ['Download Receipt', 'Generate and download your digital PDF receipt instantly.'],
]

const impacts = [
  ['Reduced office visits', 'Handle everything from home instead of queueing at the municipal office.'],
  ['Better tax awareness', 'Clear breakdown of base tax, rebate, penalty and previous dues.'],
  ['Improved payment convenience', 'Pay anytime with UPI, card or net banking (simulated).'],
  ['Reduced waiting time', 'Instant calculations, receipts and answers instead of waiting in lines.'],
  ['Transparent records', 'Every payment tracked with receipt numbers and transaction references.'],
]

export default function Home() {
  const [stats, setStats] = useState(null)
  useEffect(() => {
    api.get('/public/stats').then((r) => setStats(r.data)).catch(() => {})
  }, [])

  return (
    <>
      {/* HERO */}
      <section className="hero">
        <div className="container">
          <div className="row align-items-center g-5">
            <div className="col-lg-7">
              <span className="hero-badge mb-3">🤖 AI-Powered · 🏛️ Government-Service Style · 📱 Mobile-First</span>
              <h1 className="mt-3 mb-3">Smart Property Tax Management for Everyone</h1>
              <p className="lead mb-4">
                Making property tax payments simpler, smarter and more transparent
                through digital technology and AI.
              </p>
              <div className="d-flex flex-wrap gap-2 mb-4">
                <Link to="/register" className="btn btn-primary btn-lg px-4">Get Started</Link>
                <Link to="/tax-info" className="btn btn-outline-light btn-lg px-4">Check Tax Information</Link>
                <Link to="/features" className="btn btn-teal btn-lg px-4">Explore Features</Link>
              </div>
              {stats && (
                <div className="d-flex gap-4 flex-wrap">
                  {[['Registered Citizens', stats.citizens], ['Properties', stats.properties],
                    ['Payments Made', stats.payments]].map(([l, v]) => (
                    <div key={l}>
                      <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#fff' }}>{v}</div>
                      <div style={{ color: '#94a3b8', fontSize: 13 }}>{l}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="col-lg-5">
              <div className="hero-art"><HeroArt /></div>
            </div>
          </div>
        </div>
      </section>

      {/* A. ABOUT THE PLATFORM */}
      <section className="section" id="about">
        <div className="container">
          <div className="row g-5 align-items-center">
            <div className="col-lg-6">
              <span className="text-uppercase small fw-bold" style={{ color: 'var(--teal)' }}>
                About the Platform
              </span>
              <h2 className="section-title mt-2">Replacing queues with clicks</h2>
              <p className="text-muted" style={{ lineHeight: 1.8 }}>
                Traditional property tax collection depends on office visits, long queues,
                paper receipts and unclear dues. House owners often travel multiple times,
                wait for hours, and still cannot verify how their tax was calculated.
              </p>
              <p className="text-muted" style={{ lineHeight: 1.8 }}>
                This Community Social Project demonstrates a complete digital alternative:
                citizens register online, add their properties, view transparent tax
                calculations, make simulated payments and download digital receipts —
                while administrators monitor collections, overdue records and payment
                trends through an analytics dashboard enhanced with AI.
              </p>
              <div className="alert alert-warning mt-3 mb-0" style={{ fontSize: 13.5 }}>
                ⚠️ Academic demonstration only. Tax rates are illustrative sample values
                from the project proposal — <strong>not verified official municipal rates</strong>.
              </div>
            </div>
            <div className="col-lg-6">
              <div className="row g-3">
                {[
                  ['❌', 'Traditional Workflow', [
                    'Office visits and long queues', 'Unclear tax computation',
                    'Paper receipts easily lost', 'No timely reminders',
                    'Difficult payment tracking']],
                  ['✅', 'Proposed Digital Workflow', [
                    '24×7 online access', 'Transparent full breakdown',
                    'Instant digital PDF receipts', 'AI risk-based reminders',
                    'Complete searchable records']],
                ].map(([icon, title, items]) => (
                  <div className="col-md-6" key={title}>
                    <div className="card h-100 p-3">
                      <div className="fw-bold mb-2" style={{ color: 'var(--navy)' }}>{icon} {title}</div>
                      <ul className="list-unstyled small text-muted mb-0" style={{ lineHeight: 2 }}>
                        {items.map((i) => <li key={i}>• {i}</li>)}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* B. KEY FEATURES */}
      <section className="section section-alt" id="features">
        <div className="container">
          <h2 className="section-title">Key Features</h2>
          <p className="section-sub">Everything a citizen and administrator need — in one platform.</p>
          <div className="row g-4">
            {keyFeatures.map(([icon, title, desc]) => (
              <div className="col-md-6 col-lg-3" key={title}>
                <div className="card feature-card p-4">
                  <div className="feature-icon">{icon}</div>
                  <h6 className="mb-2">{title}</h6>
                  <p className="small text-muted mb-0" style={{ lineHeight: 1.7 }}>{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* C. HOW IT WORKS */}
      <section className="section" id="how">
        <div className="container">
          <h2 className="section-title">How It Works</h2>
          <p className="section-sub">Five simple steps from registration to receipt.</p>
          <div className="row g-4">
            {steps.map(([title, desc], i) => (
              <div className="col-md-6 col-lg" key={title} style={{ minWidth: 200 }}>
                <div className="card p-4 h-100 text-center">
                  <div className="step-num mx-auto mb-3">{i + 1}</div>
                  <h6>{title}</h6>
                  <p className="small text-muted mb-0" style={{ lineHeight: 1.7 }}>{desc}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="text-center mt-4">
            <Link to="/how-it-works" className="btn btn-outline-primary">
              View detailed workflow →
            </Link>
          </div>
        </div>
      </section>

      {/* D. IMPACT */}
      <section className="section section-alt" id="impact">
        <div className="container">
          <h2 className="section-title">Expected Community Impact</h2>
          <p className="section-sub">
            Benefits measured against the baseline collection process observed during
            the CSP community engagement phases.
          </p>
          <div className="row g-4">
            {impacts.map(([title, desc]) => (
              <div className="col-md-6 col-lg-4" key={title}>
                <div className="card p-4 h-100">
                  <div className="d-flex gap-2 align-items-start">
                    <span style={{ fontSize: 22 }}>✅</span>
                    <div>
                      <h6 className="mb-1">{title}</h6>
                      <p className="small text-muted mb-0" style={{ lineHeight: 1.7 }}>{desc}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="text-center mt-4">
            <Link to="/community-impact" className="btn btn-teal">
              Read the full community impact report →
            </Link>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="section" style={{ background: 'var(--card)' }}>
        <div className="container text-center">
          <h2 className="section-title">Ready to try the digital workflow?</h2>
          <p className="section-sub mx-auto">
            Register as a citizen to add properties, calculate tax and make a simulated
            payment — or explore the administrator analytics dashboard.
          </p>
          <div className="d-flex gap-2 justify-content-center flex-wrap">
            <Link to="/register" className="btn btn-primary btn-lg">Create Citizen Account</Link>
            <Link to="/admin-login" className="btn btn-navy btn-lg">Admin Login</Link>
            <Link to="/faq" className="btn btn-outline-secondary btn-lg">Read FAQ</Link>
          </div>
        </div>
      </section>
    </>
  )
}
