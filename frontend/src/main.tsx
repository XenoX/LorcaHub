import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { registerSW } from 'virtual:pwa-register'

// Enregistrer le Service Worker (cache images uniquement, pas de précaching)
registerSW({
  onOfflineReady() {
    console.log('✅ Service Worker prêt')
  },
  onRegisterError(error) {
    console.error('❌ Erreur SW:', error)
  }
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
