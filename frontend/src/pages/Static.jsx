import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errMsg } from '../api'

function PageHero({ eyebrow, title, sub }) {
  return (
    <section style={{
      background: 'linear-gradient(135deg,#0b1f36,#123a63)', color: '#fff', padding: '52px 0',
    }}>
      <div className="container">
        <span className="hero-badge">{eyebrow}</span>
        <h1 className="mt-3 mb-2" style={{ color: '#fff', fontSize: 'clamp(1.6rem,3.4vw,2.5rem)' }}>
          {title}
        </h1>
        <p className="lead mb-0" style={{ color: '#cbd5e1', maxWidth: 760 }}>{sub}</p>
      </div>
    </section>
  )
}

/* ================= ABOUT ================= */
export function About() {
  return (
    <>
      <PageHero eyebrow="ℹ️ About the Project"
        title="About House Digital Tax Collection"
        sub="A Community Social Project exploring how AI and digital technology can make municipal property tax collection simpler and more transparent." />
      <section className="section">
        <div className="container">
          <div className="row g-5">
            <div className="col-lg-8">
              <h3>The Problem</h3>
              <p className="text-muted" style={{ lineHeight: 1.8 }}>
                In many communities, property tax collection still depends on physical office
                visits. House owners must travel to the municipal office, wait in queues,
                are unclear about their exact dues, and collect paper receipts that are easy to lose.
                Late payments attract penalties that owners often discover only when they
                next visit the office. Administrators, meanwhile, struggle with manual
                registers, limited visibility into collection trends, and no systematic way
                to remind citizens before due dates.
              </p>
              <h3 className="mt-4">The Proposed Solution</h3>
              <p className="text-muted" style={{ lineHeight: 1.8 }}>
                This platform provides a complete digital workflow: citizen registration,
                property management, a transparent tax calculator (base tax → rebate →
                penalty → previous dues → total), simulated online payments, instant PDF
                receipts, AI-powered reminders prioritised by a machine-learning risk
                model, and an AI FAQ assistant trained on verified answers. Administrators
                get a separate dashboard with collection charts, KPI analytics, payment
                trends, reminder management and report exports — all backed by a real
                FastAPI + SQLite database.
              </p>
              <h3 className="mt-4">Academic Disclosure</h3>
              <div className="alert alert-warning">
                This is an <strong>academic CSP demonstration platform</strong>. It is not
                connected to any government payment gateway. All tax rates, zone factors,
                rebate and penalty values are <strong>illustrative sample assumptions</strong>
                from the project proposal, configurable in the database, and must not be
                treated as official government tax assessments.
              </div>
            </div>
            <div className="col-lg-4">
              <div className="card p-4 mb-4">
                <h6 className="mb-3">📁 Project Metadata</h6>
                {[
                  ['Type', 'Community Social Project (CSP)'],
                  ['Domain', 'Digital Governance / E-Taxation'],
                  ['Backend', 'Python FastAPI + SQLite'],
                  ['Frontend', 'React + Bootstrap 5 + Chart.js'],
                  ['AI/ML', 'scikit-learn (Logistic Regression, TF-IDF)'],
                  ['PDF', 'ReportLab'],
                ].map(([k, v]) => (
                  <div className="d-flex justify-content-between small py-2"
                       style={{ borderBottom: '1px dashed var(--border)' }} key={k}>
                    <span className="text-muted">{k}</span><strong>{v}</strong>
                  </div>
                ))}
              </div>
              <div className="card p-4">
                <h6 className="mb-3">👥 Project Team</h6>
                {['Team Lead — Full-stack & AI', 'Backend Developer — FastAPI & DB',
                  'Frontend Developer — React UI/UX', 'ML Engineer — Risk model & Chatbot',
                  'Database & Security Analyst', 'Documentation & CSP Field Work'].map((r) => (
                  <div className="small py-1 text-muted" key={r}>• {r}</div>
                ))}
                <p className="small text-muted mt-2 mb-0">
                  (Synthetic team structure for demonstration; real names to be filled by
                  the submitting team.)
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

/* ================= HOW IT WORKS ================= */
export function HowItWorks() {
  const citizenFlow = [
    ['Registration', 'Citizen registers with name, mobile, email and a hashed password. Duplicate accounts are rejected.'],
    ['Login', 'Login with mobile number or email. A secure bearer token starts the session.'],
    ['Add Property', 'Enter address, city, ward/zone, area (sq ft), property type and usage type. The system assigns a unique Property ID (e., KA-014).'],
    ['View Tax Dues', 'Open-tax records show base tax, rebate, penalty, previous dues and the live payable amount.'],
    ['Tax Calculation', 'The calculator applies: Base = Area × Rate × Zone × Usage; Total = Base − Rebate + Penalty + Previous Dues.'],
    ['Make Payment', 'Select a property, review the summary, choose a demo method (UPI/Card/Net Banking) and confirm. The backend verifies and records the transaction.'],
    ['Digital Receipt', 'A unique receipt number is generated; the PDF receipt can be viewed, printed or downloaded.'],
    ['Reminders & AI', 'In-app reminders are recorded by due-date category and AI risk priority; the FAQ assistant answers questions instantly.'],
  ]
  const adminFlow = [
    ['Admin Login', 'Separate administrator login with role verification on every admin API route.'],
    ['Overview Monitoring', 'Cards for citizens, properties, collected vs pending tax, on-time rate and overdue counts.'],
    ['Analytics', 'Six Chart.js charts: monthly collections, paid vs pending, on-time vs late, property types, zone-wise collection, monthly trends.'],
    ['AI Risk Dashboard', 'Logistic Regression model predicts Low/Medium/High delay risk per property with suggested reminder actions.'],
    ['Records & Reports', 'Search, filter and paginate properties; update tax records; export CSV/XLSX reports.'],
  ]
  return (
    <>
      <PageHero eyebrow="🔄 Workflow" title="How It Works"
        sub="A step-by-step walkthrough of the citizen journey and the administrator journey." />
      <section className="section">
        <div className="container">
          <div className="row g-5">
            <div className="col-lg-7">
              <h4 className="divider-title">👤 Citizen Journey</h4>
              {citizenFlow.map(([t, d], i) => (
                <div className="d-flex gap-3 mb-4" key={t}>
                  <div className="step-num">{i + 1}</div>
                  <div>
                    <h6 className="mb-1">{t}</h6>
                    <p className="small text-muted mb-0" style={{ lineHeight: 1.75 }}>{d}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="col-lg-5">
              <h4 className="divider-title">🛡️ Administrator Journey</h4>
              {adminFlow.map(([t, d], i) => (
                <div className="d-flex gap-3 mb-4" key={t}>
                  <div className="step-num" style={{ background: 'var(--teal)' }}>{i + 1}</div>
                  <div>
                    <h6 className="mb-1">{t}</h6>
                    <p className="small text-muted mb-0" style={{ lineHeight: 1.75 }}>{d}</p>
                  </div>
                </div>
              ))}
              <div className="card p-3 mt-3" style={{ background: 'rgba(13,148,136,.08)' }}>
                <small className="text-muted">
                  💡 Try it: log in as <span className="mono">admin@demo.ac.in</span> /
                  <span className="mono"> Admin@123</span> (development demo account
                  configured via environment variables).
                </small>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

/* ================= FEATURES ================= */
export function Features() {
  const groups = [
    ['👨‍💼 Citizen Features', [
      'Registration & secure login (mobile or email)',
      'Add / view / update own properties with unique Property IDs',
      'Tax calculator with full breakdown (base, rebate, penalty, previous dues)',
      'Current dues with live overdue penalty computation',
      'Simulated payment: UPI, Debit Card, Credit Card, Net Banking',
      'Digital receipts: view, print and download PDF',
      'Payment history with transaction references',
      'In-app AI-prioritised reminders & notifications',
      'AI FAQ chatbot (TF-IDF + cosine similarity)',
      'Profile & password management',
    ]],
    ['🛡️ Admin Features', [
      'Overview cards: citizens, properties, collected, pending, on-time rate, overdue',
      'Six Chart.js analytics charts fed by backend APIs',
      'Property table with search, zone/status filters and pagination',
      'Citizen management (view, update, delete with confirmation)',
      'Tax record management & new-year record generation',
      'Payment management with receipt lookup',
      'AI late-payment risk prediction dashboard',
      'Reminder management (create, mark sent)',
      'KPI analytics: on-time rate, online share, time-to-pay, query response',
      'CSV/Excel report exports & tax settings editor',
    ]],
    ['⚙️ System Features', [
      'Three-tier architecture: React → FastAPI → SQLite',
      'PBKDF2 password hashing (320k iterations, per-user salt)',
      'JWT-style bearer tokens with HMAC verification & expiry',
      'Role-based access control on every protected route',
      'Ownership checks — citizens access only their own records',
      'Parameterised SQL (SQLAlchemy ORM) — injection protection',
      'Payment verified server-side inside DB transactions; duplicate prevention',
      'Environment-variable configuration for secrets & demo accounts',
      'Responsive mobile-first UI with optional dark mode',
      'Seeded synthetic demo data — no real citizen information',
    ]],
  ]
  return (
    <>
      <PageHero eyebrow="✨ Features" title="Everything the platform can do"
        sub="A complete feature matrix for citizens, administrators and the underlying system." />
      <section className="section">
        <div className="container">
          <div className="row g-4">
            {groups.map(([title, items]) => (
              <div className="col-lg-4" key={title}>
                <div className="card p-4 h-100">
                  <h5 className="mb-3">{title}</h5>
                  {items.map((f) => (
                    <div className="d-flex gap-2 small py-1" key={f} style={{ lineHeight: 1.7 }}>
                      <span style={{ color: 'var(--success)' }}>✔</span><span className="text-muted">{f}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="text-center mt-4">
            <Link to="/register" className="btn btn-primary">Try the citizen portal →</Link>
          </div>
        </div>
      </section>
    </>
  )
}

/* ================= TAX INFORMATION ================= */
export function TaxInfo() {
  const example = [
    ['Property area', '1,200 sq ft'], ['Rate per sq ft', '₹2'],
    ['Zone factor (Zone A)', '1.5'], ['Usage factor (Residential)', '1.0'],
    ['Base Tax = 1200 × 2 × 1.5 × 1.0', '₹3,600'],
    ['Early payment rebate (5%)', '− ₹180'],
    ['Penalty example: 3 months overdue (2%/month)', '+ ₹216'],
    ['Previous dues', '+ ₹0'],
    ['Total (with penalty, before rebate)', '₹3,816'],
  ]
  return (
    <>
      <PageHero eyebrow="📋 Tax Information" title="Understanding your property tax"
        sub="How base tax, rebates, penalties and previous dues are computed on this platform." />
      <section className="section">
        <div className="container">
          <div className="row g-5">
            <div className="col-lg-7">
              <h3>The Formula</h3>
              <div className="card p-4 mono mb-4" style={{ background: '#0b1f36', color: '#7dd3fc' }}>
                <div>Base Tax = Area × Rate per sq ft × Zone Factor × Usage Factor</div>
                <div className="mt-2">Rebate = Base Tax × Rebate Percentage</div>
                <div>Penalty = Base Tax × Monthly Penalty % × Overdue Months</div>
                <div className="mt-2" style={{ color: '#fbbf24' }}>
                  Total Tax = Base Tax − Rebate + Penalty + Previous Dues
                </div>
              </div>
              <h5>Components explained</h5>
              <div className="link-list">
                {[
                  ['Base Tax', 'The fundamental amount from area, rate, zone and usage factors.'],
                  ['Rebate', 'A discount (5% in the demo) applied when you pay on or before the due date.'],
                  ['Penalty', '2% of base tax per month of delay, capped at 24 months (demo values).'],
                  ['Previous Dues', 'Outstanding amounts carried forward from earlier unpaid records.'],
                  ['Zone Factor', 'Ward-based multiplier (A=1.5, B=1.2, C=1.0, D=0.8 in demo settings).'],
                  ['Usage Factor', 'Residential=1.0, Mixed=1.3, Commercial=1.6 in demo settings.'],
                ].map(([t, d]) => (
                  <div key={t}><strong>{t}</strong> — <span className="text-muted">{d}</span></div>
                ))}
              </div>
              <div className="alert alert-danger mt-4">
                🚨 <strong>Disclaimer:</strong> All rates above are illustrative academic demo
                assumptions from the project proposal — <u>not verified official municipal
                tax rates</u>. They are stored in the <span className="mono">tax_settings</span>
                table and can be changed by administrators.
              </div>
            </div>
            <div className="col-lg-5">
              <div className="card p-4">
                <h5 className="mb-3">🧮 Worked Example (from proposal)</h5>
                <table className="table table-sm mb-0">
                  <tbody>
                    {example.map(([k, v], i) => (
                      <tr key={k} className={i >= 4 ? 'fw-bold' : ''}>
                        <td style={{ fontSize: 13.5 }}>{k}</td>
                        <td className="text-end" style={{ fontSize: 13.5 }}>{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="card p-4 mt-4">
                <h6>📅 Due dates & reminders</h6>
                <p className="small text-muted mb-2" style={{ lineHeight: 1.7 }}>
                  Each tax year has a due date (demo: 31 March). The system records
                  reminders in four categories: <em>Upcoming tax due</em> (≤30 days),
                  <em> Tax due today</em>, <em> Overdue payment</em> and
                  <em> Pending payment</em>, prioritised by the AI risk level.
                </p>
                <Link to="/citizen/calculator" className="btn btn-teal btn-sm w-100">
                  Open the Tax Calculator
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

/* ================= AI ASSISTANCE ================= */
export function AIAssistance() {
  return (
    <>
      <PageHero eyebrow="🤖 AI Assistance" title="Two AI systems working for citizens and administrators"
        sub="Machine learning for delay-risk prioritisation and NLP for instant FAQ answers — both trained on synthetic/verified academic datasets." />
      <section className="section">
        <div className="container">
          <div className="row g-4">
            <div className="col-lg-6">
              <div className="card p-4 h-100">
                <div className="feature-icon">🧠</div>
                <h4>Late-Payment Risk Prediction</h4>
                <p className="text-muted small" style={{ lineHeight: 1.8 }}>
                  A <strong>Logistic Regression</strong> classifier (scikit-learn) estimates
                  whether a property's tax payment may be delayed.
                </p>
                <h6>Input features</h6>
                <ul className="small text-muted" style={{ lineHeight: 1.9 }}>
                  <li>Previous late payment history</li><li>Tax amount</li>
                  <li>Property type</li><li>Zone</li><li>Previous online payment behaviour</li>
                </ul>
                <h6>Output</h6>
                <div className="d-flex gap-2 mb-3">
                  <span className="badge badge-low">Low Risk</span>
                  <span className="badge badge-medium">Medium Risk</span>
                  <span className="badge badge-high">High Risk</span>
                </div>
                <div className="alert alert-info small mb-0">
                  Trained on a <strong>synthetic 600-row dataset</strong> for academic
                  demonstration (test accuracy ≈ 81%). Used <u>only to prioritise helpful
                  reminders</u> — never to penalise, deny services, or make automatic
                  decisions. No sensitive personal characteristics are used.
                </div>
              </div>
            </div>
            <div className="col-lg-6">
              <div className="card p-4 h-100">
                <div className="feature-icon" style={{ background: 'rgba(13,148,136,.12)', color: 'var(--teal)' }}>💬</div>
                <h4>FAQ Chatbot Assistant</h4>
                <p className="text-muted small" style={{ lineHeight: 1.8 }}>
                  Your question is converted to a <strong>TF-IDF vector</strong> and compared
                  with 25 stored questions using <strong>cosine similarity</strong>. The
                  closest verified answer is returned; if similarity is too low, the assistant
                  asks you to contact the administrator.
                </p>
                <div className="chat-body mb-3" style={{ height: 190 }}>
                  <div className="bubble bubble-user">How can I download my receipt?</div>
                  <div className="bubble bubble-bot">
                    After a successful payment, go to ‘Digital Receipts’, find the receipt and
                    click View, Print or Download PDF… <span className="badge bg-success ms-1">match 0.94</span>
                  </div>
                </div>
                <div className="alert alert-warning small mb-0">
                  The chatbot answers only from <strong>predefined verified answers</strong> —
                  it cannot invent official tax policies.
                </div>
              </div>
            </div>
          </div>
          <div className="text-center mt-4">
            <Link to="/citizen/assistant" className="btn btn-primary me-2">Open AI Assistant</Link>
            <Link to="/admin/risk" className="btn btn-navy">View Risk Dashboard</Link>
          </div>
        </div>
      </section>
    </>
  )
}

/* ================= FAQ (public) ================= */
const publicFaqs = [
  ['What is property tax?', 'An annual tax paid by property owners to the local municipal authority, based on area, zone and usage type.'],
  ['Is this an official government portal?', 'No. It is an academic CSP demonstration platform, not connected to any government payment gateway.'],
  ['Are the payments real?', 'No. All payments are simulated — no card numbers or banking passwords are ever collected.'],
  ['How do I register?', 'Click Register, fill your name, mobile, email and password, and confirm. Login works with mobile or email.'],
  ['How is tax calculated?', 'Base = Area × Rate × Zone × Usage; Total = Base − Rebate + Penalty + Previous Dues.'],
  ['What is the rebate?', 'A 5% discount (demo value) on base tax when paid on or before the due date.'],
  ['What is the penalty?', '2% of base tax per month of delay (demo value), capped at 24 months.'],
  ['How do I download a receipt?', 'After payment, open Digital Receipts and click Download PDF — receipts come from verified database records.'],
  ['Can I use it on mobile?', 'Yes — the interface is mobile-first and fully responsive.'],
  ['Who can see my property data?', 'Only you and authorised administrators. Citizens can access only their own records.'],
]
export function FAQ() {
  return (
    <>
      <PageHero eyebrow="❓ FAQ" title="Frequently Asked Questions"
        sub="Quick answers about registration, tax calculation, payments and the demonstration platform." />
      <section className="section">
        <div className="container" style={{ maxWidth: 860 }}>
          {publicFaqs.map(([q, a], i) => (
            <div className="card mb-2" key={q}>
              <div className="card-body py-3">
                <div className="d-flex justify-content-between align-items-center"
                     data-bs-toggle="collapse" data-bs-target={`#faq${i}`}
                     style={{ cursor: 'pointer' }}>
                  <strong>{q}</strong><span className="text-muted">▾</span>
                </div>
                <div id={`faq${i}`} className={`collapse ${i === 0 ? 'show' : ''}`}>
                  <p className="text-muted small mt-2 mb-0" style={{ lineHeight: 1.75 }}>{a}</p>
                </div>
              </div>
            </div>
          ))}
          <div className="text-center mt-4">
            <p className="text-muted">Still have questions?</p>
            <Link to="/citizen/assistant" className="btn btn-teal me-2">Ask the AI Assistant</Link>
            <Link to="/contact" className="btn btn-primary">Contact Us</Link>
          </div>
        </div>
      </section>
    </>
  )
}

/* ================= CONTACT ================= */
export function Contact() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' })
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [err, setErr] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setErr(''); setBusy(true)
    try {
      await api.post('/public/contact', form)
      setDone(true)
      setForm({ name: '', email: '', subject: '', message: '' })
    } catch (e2) { setErr(errMsg(e2)) } finally { setBusy(false) }
  }

  const field = (k, label, type = 'text', area = false) => (
    <div className="mb-3" key={k}>
      <label className="form-label">{label} *</label>
      {area ? (
        <textarea className="form-control" rows={5} required minLength={5}
          value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
      ) : (
        <input className="form-control" type={type} required
          value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
      )}
    </div>
  )

  return (
    <>
      <PageHero eyebrow="📬 Contact / Feedback" title="Contact the project team"
        sub="Send feedback, questions or suggestions about the demonstration platform. Messages are recorded for administrators." />
      <section className="section">
        <div className="container">
          <div className="row g-4" style={{ maxWidth: 980, margin: '0 auto' }}>
            <div className="col-lg-5">
              <div className="card p-4 h-100">
                <h5>Reach us</h5>
                <div className="mt-3 small text-muted" style={{ lineHeight: 2.2 }}>
                  📧 <strong>Email:</strong> csp.demo@gec.ac.in<br />
                  📞 <strong>Phone:</strong> +91 90000 00000<br />
                  📍 <strong>Address:</strong> Department of CSE, Government Engineering College, Bengaluru<br />
                  🕐 <strong>Hours:</strong> Mon–Fri, 10:00–17:00
                </div>
                <div className="alert alert-warning small mt-3 mb-0">
                  This is a demonstration contact channel for the academic project.
                </div>
              </div>
            </div>
            <div className="col-lg-7">
              <div className="card p-4">
                <h5 className="mb-3">Send a message</h5>
                {done && (
                  <div className="alert alert-success">
                    ✅ Thank you! Your message has been recorded. Our team will get back to you.
                    <button className="btn btn-sm btn-outline-success ms-2"
                            onClick={() => setDone(false)}>Send another</button>
                  </div>
                )}
                {err && <div className="alert alert-danger">{err}</div>}
                {!done && (
                  <form onSubmit={submit}>
                    <div className="row">
                      <div className="col-md-6">{field('name', 'Full name')}</div>
                      <div className="col-md-6">{field('email', 'Email', 'email')}</div>
                    </div>
                    {field('subject', 'Subject')}
                    {field('message', 'Message', 'text', true)}
                    <button className="btn btn-primary" disabled={busy}>
                      {busy ? 'Sending…' : 'Submit Feedback'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

/* ================= COMMUNITY IMPACT ================= */
export function CommunityImpact() {
  const before = ['Dependence on office visits', 'Long queues at collection counters',
    'Unclear tax dues and computations', 'No timely reminders before due dates',
    'Paper-based receipts easily lost', 'Difficult payment tracking across years']
  const after = ['Online access to tax information 24×7', 'Convenient simulated payment workflow',
    'Clear tax breakdown (base/rebate/penalty/dues)', 'Digital PDF receipt generation',
    'AI-prioritised reminder management', 'Better administrative records & analytics',
    'Faster access to verified FAQ answers']
  const phases = [
    ['Phase 1 — Baseline Visit', 'Visit the selected community with permission, observe the existing tax collection process and understand house-owner difficulties.'],
    ['Phase 2 — Need Analysis', 'Survey 30–50 house owners and tenants (Google/paper forms), analyse reasons for delayed payments.'],
    ['Phase 3 — Execution', 'Design the digital workflow, build citizen portal, admin dashboard and AI features, test with sample data.'],
    ['Phase 4 — Evaluation', 'Collect user feedback, compare existing vs proposed workflow, measure KPIs, document results and limitations.'],
  ]
  return (
    <>
      <PageHero eyebrow="🤝 Community Impact" title="Social impact of the proposed system"
        sub="Before vs after comparison, CSP methodology and future scope of the project." />
      <section className="section">
        <div className="container">
          <div className="row g-4 mb-5">
            <div className="col-md-6">
              <div className="card p-4 h-100" style={{ borderTop: '4px solid var(--danger)' }}>
                <h5 className="mb-3">❌ Before the proposed system</h5>
                {before.map((x) => (
                  <div className="d-flex gap-2 py-1 small" key={x}>
                    <span className="impact-x">✗</span><span className="text-muted">{x}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="col-md-6">
              <div className="card p-4 h-100" style={{ borderTop: '4px solid var(--success)' }}>
                <h5 className="mb-3">✅ After the proposed system</h5>
                {after.map((x) => (
                  <div className="d-flex gap-2 py-1 small" key={x}>
                    <span className="impact-check">✓</span><span className="text-muted">{x}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <h3 className="divider-title">🔬 CSP Methodology & Community Engagement</h3>
          <div className="row g-3 mb-5">
            {phases.map(([t, d]) => (
              <div className="col-md-6" key={t}>
                <div className="card p-4 h-100">
                  <h6 style={{ color: 'var(--royal)' }}>{t}</h6>
                  <p className="small text-muted mb-0" style={{ lineHeight: 1.75 }}>{d}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="alert alert-info">
            📝 <strong>Evidence policy:</strong> Survey responses and field observations will be
            added only after actual community engagement. <u>No survey data or field
            observations are fabricated</u> in this demonstration.
          </div>

          <h3 className="divider-title">🚀 Future Scope</h3>
          <div className="row g-3">
            {[
              ['💳', 'Official payment gateway', 'Razorpay test-mode integration, then authorised live payments.'],
              ['📩', 'SMS & WhatsApp notifications', 'Real reminder delivery via authorised messaging services.'],
              ['🗣️', 'Kannada language support', 'Regional language UI for wider community adoption.'],
              ['☁️', 'Cloud hosting', 'Deploy on cloud infrastructure with automated backups.'],
              ['🗄️', 'PostgreSQL', 'Migrate from SQLite to PostgreSQL for production scale.'],
              ['🏛️', 'Municipal system integration', 'Requires permission and official government API access.'],
            ].map(([i, t, d]) => (
              <div className="col-md-4" key={t}>
                <div className="card p-3 h-100">
                  <div className="fw-bold small">{i} {t}</div>
                  <div className="text-muted small mt-1" style={{ lineHeight: 1.6 }}>{d}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="alert alert-warning mt-4">
            Actual government integration requires permission and official API access.
            This platform is an academic demonstration only.
          </div>
        </div>
      </section>
    </>
  )
}
