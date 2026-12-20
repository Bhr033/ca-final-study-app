import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { ensureServiceWorker } from './utils/notifications'
import { applyReminders } from './utils/reminders'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Register the offline/notification service worker as soon as the app loads.
ensureServiceWorker()

// Keep the 2-hourly study reminders scheduled (Android app only).
applyReminders()
