import React, { useEffect, useState } from 'react'
import api, { errMsg } from '../../api'
import { useAuth } from '../../auth'
import { PageHead, Loader, useToasts, ToastZone } from '../../components/ui'

export default function Profile() {
  const { user, login } = useAuth()
  const { toasts, push } = useToasts()
  const [profile, setProfile] = useState(null)
  const [pw, setPw] = useState({ current_password: '', new_password: '', confirm: '' })
  const [busy, setBusy] = useState(false)
  const [pwBusy, setPwBusy] = useState(false)

  useEffect(() => {
    api.get('/auth/me').then((r) => setProfile(r.data)).catch((e) => push(errMsg(e), 'error'))
  }, [])

  const saveProfile = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await api.put('/auth/profile', {
        name: profile.name, mobile: profile.mobile, email: profile.email,
        address: profile.address || '',
      })
      // keep session in sync
      login(localStorage.getItem('tax_token'), { ...user, name: profile.name })
      push('Profile updated successfully', 'success')
    } catch (e2) { push(errMsg(e2), 'error') } finally { setBusy(false) }
  }

  const changePw = async (e) => {
    e.preventDefault()
    if (pw.new_password !== pw.confirm) return push('New passwords do not match', 'error')
    setPwBusy(true)
    try {
      await api.post('/auth/change-password', {
        current_password: pw.current_password, new_password: pw.new_password,
      })
      push('Password changed successfully', 'success')
      setPw({ current_password: '', new_password: '', confirm: '' })
    } catch (e2) { push(errMsg(e2), 'error') } finally { setPwBusy(false) }
  }

  if (!profile) return <Loader text="Loading profile…" />

  return (
    <>
      <PageHead title="⚙️ Profile & Settings"
        subtitle="Manage your account information and security." />
      <div className="row g-4" style={{ maxWidth: 980 }}>
        <div className="col-lg-7">
          <div className="card p-4">
            <h6 className="mb-3">👤 Personal information</h6>
            <form onSubmit={saveProfile}>
              <div className="mb-3">
                <label className="form-label">Full name *</label>
                <input className="form-control" required minLength={2}
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
              </div>
              <div className="row">
                <div className="col-sm-6 mb-3">
                  <label className="form-label">Mobile *</label>
                  <input className="form-control" required pattern="[0-9]{10,13}"
                    value={profile.mobile}
                    onChange={(e) => setProfile({ ...profile, mobile: e.target.value })} />
                </div>
                <div className="col-sm-6 mb-3">
                  <label className="form-label">Email *</label>
                  <input className="form-control" type="email" required
                    value={profile.email}
                    onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
                </div>
              </div>
              <div className="mb-3">
                <label className="form-label">Address</label>
                <input className="form-control" value={profile.address || ''}
                  onChange={(e) => setProfile({ ...profile, address: e.target.value })} />
              </div>
              <div className="small text-muted mb-3">
                Account created: {String(profile.created_at).slice(0, 10)} · Role: {profile.role}
              </div>
              <button className="btn btn-primary" disabled={busy}>
                {busy ? 'Saving…' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
        <div className="col-lg-5">
          <div className="card p-4 mb-4">
            <h6 className="mb-3">🔒 Change password</h6>
            <form onSubmit={changePw}>
              <div className="mb-3">
                <label className="form-label">Current password *</label>
                <input className="form-control" type="password" required
                  value={pw.current_password}
                  onChange={(e) => setPw({ ...pw, current_password: e.target.value })} />
              </div>
              <div className="mb-3">
                <label className="form-label">New password * (min 6)</label>
                <input className="form-control" type="password" required minLength={6}
                  value={pw.new_password}
                  onChange={(e) => setPw({ ...pw, new_password: e.target.value })} />
              </div>
              <div className="mb-3">
                <label className="form-label">Confirm new password *</label>
                <input className="form-control" type="password" required minLength={6}
                  value={pw.confirm}
                  onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
              </div>
              <button className="btn btn-navy" disabled={pwBusy}>
                {pwBusy ? 'Updating…' : 'Update Password'}
              </button>
            </form>
          </div>
          <div className="alert alert-light border small mb-0">
            🔐 Passwords are stored only as salted PBKDF2 hashes (320,000 iterations).
            Never share your password with anyone.
          </div>
        </div>
      </div>
      <ToastZone toasts={toasts} />
    </>
  )
}
