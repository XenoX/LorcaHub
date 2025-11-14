import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { registerSW } from 'virtual:pwa-register'
import { UpdateNotification } from './components/UpdateNotification'

let needRefresh = false
let updateSWCallback: ((reloadPage?: boolean) => Promise<void>) | null = null

// Fonction pour afficher la notification de mise à jour
function showUpdateNotification() {
  if (!needRefresh || !updateSWCallback) return

  const container = document.createElement('div')
  container.id = 'update-notification-container'
  document.body.appendChild(container)

  const root = ReactDOM.createRoot(container)

  const handleUpdate = async () => {
    if (updateSWCallback) {
      await updateSWCallback(true)
    }
    root.unmount()
    container.remove()
  }

  const handleDismiss = () => {
    root.unmount()
    container.remove()
  }

  root.render(
    <UpdateNotification onUpdate={handleUpdate} onDismiss={handleDismiss} />
  )
}

// Enregistrer le Service Worker
const updateSW = registerSW({
  onNeedRefresh() {
    needRefresh = true
    updateSWCallback = updateSW
    showUpdateNotification()
  },
  onOfflineReady() {
    console.log('✅ L\'application est prête à fonctionner en mode offline')
  },
  onRegistered(registration) {
    console.log('✅ Service Worker enregistré')

    if (registration) {
      // Vérifier les mises à jour toutes les 30 minutes
      setInterval(() => {
        console.log('🔍 Vérification des mises à jour...')
        registration.update()
      }, 30 * 60 * 1000) // 30 minutes

      // Vérifier au focus de la fenêtre (quand l'utilisateur revient sur l'onglet)
      let lastCheck = Date.now()
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
          // Vérifier seulement si la dernière vérification date de plus de 5 minutes
          const now = Date.now()
          if (now - lastCheck > 5 * 60 * 1000) {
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
