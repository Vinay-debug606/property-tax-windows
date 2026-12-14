import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth'
import { Navbar, Footer } from './components/Layout'
import { ToastZone, useToasts } from './components/ui'

import Home from './pages/Home'
import { About, HowItWorks, Features, TaxInfo, AIAssistance, FAQ, Contact, CommunityImpact } from './pages/Static'
import { Login, Register, AdminLogin } from './pages/auth'

import CitizenDashboard from './pages/citizen/Dashboard'
import MyProperties from './pages/citizen/Properties'
import AddProperty from './pages/citizen/AddProperty'
import Calculator from './pages/citizen/Calculator'
import Dues from './pages/citizen/Dues'
import PaymentHistory from './pages/citizen/PaymentHistory'
import MakePayment from './pages/citizen/MakePayment'
import Receipts from './pages/citizen/Receipts'
import Notifications from './pages/citizen/Notifications'
import Assistant from './pages/citizen/Assistant'
import Profile from './pages/citizen/Profile'

import AdminOverview from './pages/admin/Overview'
import Collections from './pages/admin/Collections'
import Pending from './pages/admin/Pending'
import AdminProperties from './pages/admin/Properties'
import Citizens from './pages/citizen/../admin/Citizens'
import TaxRecords from './pages/admin/TaxRecords'
import { Payments as AdminPayments } from './pages/admin/Shared'
import { Risk as Risk } from './pages/admin/Shared'
import { Reminders as Reminders } from './pages/admin/Shared'
import { Analytics as Analytics } from './pages/admin/Shared'
import { Reports as Reports } from './pages/admin/Shared'
import { Settings as AdminSettings } from './pages/admin/Shared'

import DashShell from './components/DashShell'

/* ---------- Guards ---------- */
function RequireAuth({ role, children }) {
  const { user } = useAuth()
  if (!user) return <Navigate to={role === 'admin' ? '/admin-login' : '/login'} replace />
  if (role && user.role !== role) return <Navigate to="/" replace />
  return children
}

/* Public pages keep navbar + footer */
function PublicLayout({ children }) {
  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar />
      <div className="flex-grow-1">{children}</div>
      <Footer />
    </div>
  )
}

export default function App() {
  const { toasts } = useToasts()
  return (
    <AuthProvider>
      <BrowserRouter>
        <ToastZone toasts={toasts} />
        <Routes>
          {/* PUBLIC */}
          <Route path="/" element={<PublicLayout><Home /></PublicLayout>} />
          <Route path="/about" element={<PublicLayout><About /></PublicLayout>} />
          <Route path="/how-it-works" element={<PublicLayout><HowItWorks /></PublicLayout>} />
          <Route path="/features" element={<PublicLayout><Features /></PublicLayout>} />
          <Route path="/tax-info" element={<PublicLayout><TaxInfo /></PublicLayout>} />
          <Route path="/ai-assistance" element={<PublicLayout><AIAssistance /></PublicLayout>} />
          <Route path="/faq" element={<PublicLayout><FAQ /></PublicLayout>} />
          <Route path="/contact" element={<PublicLayout><Contact /></PublicLayout>} />
          <Route path="/community-impact" element={<PublicLayout><CommunityImpact /></PublicLayout>} />
          <Route path="/login" element={<PublicLayout><Login /></PublicLayout>} />
          <Route path="/register" element={<PublicLayout><Register /></PublicLayout>} />
          <Route path="/admin-login" element={<PublicLayout><AdminLogin /></PublicLayout>} />

          {/* CITIZEN DASHBOARD */}
          <Route path="/citizen" element={<RequireAuth role="citizen"><DashShell role="citizen"><CitizenDashboard /></DashShell></RequireAuth>} />
          <Route path="/citizen/properties" element={<RequireAuth role="citizen"><DashShell role="citizen"><MyProperties /></DashShell></RequireAuth>} />
          <Route path="/citizen/add-property" element={<RequireAuth role="citizen"><DashShell role="citizen"><AddProperty /></DashShell></RequireAuth>} />
          <Route path="/citizen/calculator" element={<RequireAuth role="citizen"><DashShell role="citizen"><Calculator /></DashShell></RequireAuth>} />
          <Route path="/citizen/dues" element={<RequireAuth role="citizen"><DashShell role="citizen"><Dues /></DashShell></RequireAuth>} />
          <Route path="/citizen/payments" element={<RequireAuth role="citizen"><DashShell role="citizen"><PaymentHistory /></DashShell></RequireAuth>} />
          <Route path="/citizen/pay" element={<RequireAuth role="citizen"><DashShell role="citizen"><MakePayment /></DashShell></RequireAuth>} />
          <Route path="/citizen/receipts" element={<RequireAuth role="citizen"><DashShell role="citizen"><Receipts /></DashShell></RequireAuth>} />
          <Route path="/citizen/notifications" element={<RequireAuth role="citizen"><DashShell role="citizen"><Notifications /></DashShell></RequireAuth>} />
          <Route path="/citizen/assistant" element={<RequireAuth role="citizen"><DashShell role="citizen"><Assistant /></DashShell></RequireAuth>} />
          <Route path="/citizen/profile" element={<RequireAuth role="citizen"><DashShell role="citizen"><Profile /></DashShell></RequireAuth>} />

          {/* ADMIN DASHBOARD */}
          <Route path="/admin" element={<RequireAuth role="admin"><DashShell role="admin"><AdminOverview /></DashShell></RequireAuth>} />
          <Route path="/admin/collections" element={<RequireAuth role="admin"><DashShell role="admin"><Collections /></DashShell></RequireAuth>} />
          <Route path="/admin/pending" element={<RequireAuth role="admin"><DashShell role="admin"><Pending /></DashShell></RequireAuth>} />
          <Route path="/admin/properties" element={<RequireAuth role="admin"><DashShell role="admin"><AdminProperties /></DashShell></RequireAuth>} />
          <Route path="/admin/citizens" element={<RequireAuth role="admin"><DashShell role="admin"><Citizens /></DashShell></RequireAuth>} />
          <Route path="/admin/tax-records" element={<RequireAuth role="admin"><DashShell role="admin"><TaxRecords /></DashShell></RequireAuth>} />
          <Route path="/admin/payments" element={<RequireAuth role="admin"><DashShell role="admin"><AdminPayments /></DashShell></RequireAuth>} />
          <Route path="/admin/risk" element={<RequireAuth role="admin"><DashShell role="admin"><Risk /></DashShell></RequireAuth>} />
          <Route path="/admin/reminders" element={<RequireAuth role="admin"><DashShell role="admin"><Reminders /></DashShell></RequireAuth>} />
          <Route path="/admin/analytics" element={<RequireAuth role="admin"><DashShell role="admin"><Analytics /></DashShell></RequireAuth>} />
          <Route path="/admin/reports" element={<RequireAuth role="admin"><DashShell role="admin"><Reports /></DashShell></RequireAuth>} />
          <Route path="/admin/settings" element={<RequireAuth role="admin"><DashShell role="admin"><AdminSettings /></DashShell></RequireAuth>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
