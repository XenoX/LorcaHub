import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { registerSW } from 'virtual:pwa-register'

// Enregistrer le Service Worker
const updateSW = registerSW({
  onNeedRefresh() {
    // Nouvelle version disponible
    if (confirm('Nouvelle version disponible ! Voulez-vous recharger ?')) {
      updateSW(true)
    }
  },
  onOfflineReady() {
    console.log('✅ L\'application est prête à fonctionner en mode offline')
  },
  onRegistered(registration) {
    console.log('✅ Service Worker enregistré')

    // Vérifier les mises à jour toutes les heures
    if (registration) {
      setInterval(() => {
        registration.update()
      }, 60 * 60 * 1000) // 1 heure
    }
  },
  onRegisterError(error) {
    console.error('❌ Erreur lors de l\'enregistrement du Service Worker:', error)
  }
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
