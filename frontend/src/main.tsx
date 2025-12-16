import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { registerSW } from 'virtual:pwa-register'

// Enregistrer le Service Worker avec auto-update
registerSW({
  onNeedRefresh() {
    // Avec autoUpdate + skipWaiting, la page se recharge automatiquement
    console.log('🔄 Nouvelle version disponible, rechargement automatique...')
  },
  onOfflineReady() {
    console.log('✅ L\'application est prête à fonctionner en mode offline')
  },
  onRegistered(registration) {
    console.log('✅ Service Worker enregistré')

    if (registration) {
      // Vérifier les mises à jour toutes les 15 minutes
      setInterval(() => {
        console.log('🔍 Vérification des mises à jour...')
        registration.update()
      }, 15 * 60 * 1000) // 15 minutes

      // Vérifier au focus de la fenêtre (quand l'utilisateur revient sur l'onglet)
      let lastCheck = Date.now()
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
          // Vérifier seulement si la dernière vérification date de plus de 2 minutes
          const now = Date.now()
          if (now - lastCheck > 2 * 60 * 1000) {
            console.log('🔍 Vérification des mises à jour (focus)...')
            registration.update()
            lastCheck = now
          }
        }
      })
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
