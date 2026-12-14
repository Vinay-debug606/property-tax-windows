/* Axios API client - all requests go through relative /api URLs (vite proxy -> FastAPI).
   Bearer token auth (not cookies) so state-changing requests are CSRF-safe. */
import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

export function getToken() {
  return localStorage.getItem('tax_token') || ''
}
export function getUser() {
  try {
    return JSON.parse(localStorage.getItem('tax_user') || 'null')
  } catch {
    return null
  }
}
export function setSession(token, user) {
  localStorage.setItem('tax_token', token)
  localStorage.setItem('tax_user', JSON.stringify(user))
}
export function clearSession() {
  localStorage.removeItem('tax_token')
  localStorage.removeItem('tax_user')
}

api.interceptors.request.use((config) => {
  const t = getToken()
  if (t) config.headers.Authorization = `Bearer ${t}`
  return config
})

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      clearSession()
      if (!window.location.pathname.startsWith('/login') &&
          !window.location.pathname.startsWith('/register') &&
          !window.location.pathname.startsWith('/admin-login')) {
        window.location.href = '/login'
      }
    }
    return Promise.reject(err)
  }
)

export function errMsg(e) {
  const d = e?.response?.data?.detail
  if (typeof d === 'string') return d
  if (Array.isArray(d)) return d.map((x) => x.msg || 'Invalid input').join('; ')
  return 'Something went wrong. Please try again.'
}

export const inr = (n) =>
  '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })

export default api

export async function downloadReceipt(number) {
  const r = await api.get(`/receipts/${encodeURIComponent(number)}/pdf`, { responseType: 'blob' })
  const url = URL.createObjectURL(r.data)
  const a = document.createElement('a'); a.href = url; a.download = `${number}.pdf`; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
