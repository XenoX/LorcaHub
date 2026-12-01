import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import { getInitialLanguage, loadTranslations } from './i18n/loadTranslations'
import './index.css'

const render = () =>
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  )

// Load the active language's dictionary before the first render (App defaults to 'fr')
loadTranslations(getInitialLanguage('fr')).then(render, render)
