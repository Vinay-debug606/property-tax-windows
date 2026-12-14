import React, { useEffect } from 'react'
import ReactDOM from 'react-dom/client'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap/dist/js/bootstrap.bundle.min.js'
import './styles.css'
import App from './App'

// Theme bootstrap: apply saved theme before first paint of dynamic content
const saved = localStorage.getItem('tax_theme') || 'light'
document.documentElement.setAttribute('data-bs-theme', saved)

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
