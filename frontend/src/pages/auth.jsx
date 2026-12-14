import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api, { errMsg, setSession } from '../api'
import { useAuth } from '../auth'

function AuthCard({ title, subtitle, children, footer }) {
  return (
    <section className="section" style={{ minHeight: '70vh' }}>
      <div className="container" style={{ maxWidth: 480 }}>
        <div className="card p-4 p-md-5">
          <div className="text-center mb-4">
            <div className="navbar-brand-mark mx-auto mb-2" style={{ width: 46, height: 46, fontSize: 18 }}>HT</div>
            <h3 className="mb-1">{title}</h3>
            <p className="text-muted small mb-0">{subtitle}</p>
          </div>
          {children}
        </div>
        <p className="text-center small text-muted mt-3">{footer}</p>
      </div>
    </section>
  )
}

/* ================= CITIZEN LOGIN ================= */
export function Login() {
  const nav = useNavigate()
  const { login } = useAuth()
  const [form, setForm] = useState({ identifier: '', password: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setErr(''); setBusy(true)
    try {
      const { data } = await api.post('/auth/login', form)
      login(data.token, data.user)
      nav(data.user.role === 'admin' ? '/admin' : '/citizen')
    } catch (e2) { setErr(errMsg(e2)) } finally { setBusy(false) }
  }

  return (
    <AuthCard title="Citizen Login" subtitle="Sign in with your mobile number or email"
      footer={<>New here? <Link to="/register">Create an account</Link> · <Link to="/admin-login">Admin login</Link></>}>
      {err && <div className="alert alert-danger py-2">{err}</div>}
      <form onSubmit={submit}>
        <div className="mb-3">
          <label className="form-label">Mobile number or Email *</label>
          <input className="form-control" required placeholder="9876543210 or you@example.com"
            value={form.identifier} onChange={(e) => setForm({ ...form, identifier: e.target.value })} />
        </div>
        <div className="mb-4">
          <label className="form-label">Password *</label>
          <input className="form-control" type="password" required placeholder="••••••••"
            value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <button className="btn btn-primary w-100 py-2" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign In'}
        </button>
      </form>
      <div className="alert alert-light small mt-3 mb-0 border">
        🧪 Demo citizen: <span className="mono">citizen@demo.ac.in</span> /
        <span className="mono"> Citizen@123</span>
      </div>
    </AuthCard>
  )
}

/* ================= REGISTRATION ================= */
export function Register() {
  const nav = useNavigate()
  const { login } = useAuth()
  const [form, setForm] = useState({
    name: '', mobile: '', email: '', password: '', confirm_password: '',
  })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setErr('')
    if (form.password.length < 6) return setErr('Password must be at least 6 characters.')
    if (form.password !== form.confirm_password) return setErr('Passwords do not match.')
    setBusy(true)
    try {
      const { data } = await api.post('/auth/register', form)
      login(data.token, data.user)
      nav('/citizen')
    } catch (e2) { setErr(errMsg(e2)) } finally { setBusy(false) }
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  return (
    <AuthCard title="Citizen Registration" subtitle="Create your account in under a minute"
      footer={<>Already registered? <Link to="/login">Sign in</Link></>}>
      {err && <div className="alert alert-danger py-2">{err}</div>}
      <form onSubmit={submit}>
        <div className="mb-3">
          <label className="form-label">Full name *</label>
          <input className="form-control" required minLength={2} placeholder="Your full name"
            value={form.name} onChange={set('name')} />
        </div>
        <div className="row">
          <div className="col-sm-6 mb-3">
            <label className="form-label">Mobile number *</label>
            <input className="form-control" required inputMode="numeric" pattern="[0-9]{10,13}"
              placeholder="10-digit mobile" value={form.mobile} onChange={set('mobile')} />
          </div>
          <div className="col-sm-6 mb-3">
            <label className="form-label">Email address *</label>
            <input className="form-control" type="email" required placeholder="you@example.com"
              value={form.email} onChange={set('email')} />
          </div>
        </div>
        <div className="row">
          <div className="col-sm-6 mb-3">
            <label className="form-label">Password * (min 6 chars)</label>
            <input className="form-control" type="password" required minLength={6}
              value={form.password} onChange={set('password')} />
          </div>
          <div className="col-sm-6 mb-4">
            <label className="form-label">Confirm password *</label>
            <input className="form-control" type="password" required minLength={6}
              value={form.confirm_password} onChange={set('confirm_password')} />
          </div>
        </div>
        <div className="form-check mb-3">
          <input className="form-check-input" type="checkbox" required id="agree" />
          <label className="form-check-label small text-muted" htmlFor="agree">
            I understand this is an <strong>academic demonstration platform</strong> and not an
            official government portal.
          </label>
        </div>
        <button className="btn btn-primary w-100 py-2" disabled={busy}>
          {busy ? 'Creating account…' : 'Create Account'}
        </button>
      </form>
    </AuthCard>
  )
}

/* ================= ADMIN LOGIN ================= */
export function AdminLogin() {
  const nav = useNavigate()
  const { login } = useAuth()
  const [form, setForm] = useState({ identifier: '', password: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setErr(''); setBusy(true)
    try {
      const { data } = await api.post('/auth/login', form)
      if (data.user.role !== 'admin') {
        setErr('This account is not an administrator. Please use the citizen login.')
        setBusy(false); return
      }
      login(data.token, data.user)
      nav('/admin')
    } catch (e2) { setErr(errMsg(e2)) } finally { setBusy(false) }
  }

  return (
    <AuthCard title="🛡️ Administrator Login" subtitle="Authorised personnel only — role verified on the backend"
      footer={<><Link to="/login">Citizen login</Link> · <Link to="/">Back to home</Link></>}>
      {err && <div className="alert alert-danger py-2">{err}</div>}
      <form onSubmit={submit}>
        <div className="mb-3">
          <label className="form-label">Admin email or mobile *</label>
          <input className="form-control" required
            placeholder="admin email / mobile"
            value={form.identifier} onChange={(e) => setForm({ ...form, identifier: e.target.value })} />
        </div>
        <div className="mb-4">
          <label className="form-label">Password *</label>
          <input className="form-control" type="password" required
            value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <button className="btn btn-navy w-100 py-2" disabled={busy}>
          {busy ? 'Verifying…' : 'Sign In as Administrator'}
        </button>
      </form>
      <div className="alert alert-light small mt-3 mb-0 border">Demo administrator credentials are configured on the server; see the local setup documentation.</div>
    </AuthCard>
  )
}
