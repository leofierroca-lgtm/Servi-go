import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    const basePath = window.SERVIGO_BASE_PATH || ''
    navigator.serviceWorker.register(`${basePath}/sw.js`, { scope: `${basePath}/` })
      .catch((error) => console.error('No se pudo activar el modo sin conexión:', error))
  })
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
