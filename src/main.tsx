import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { migrateFromLocalStorage } from './db/migration'

const syncAppHeight = () => {
  const viewportHeight = window.visualViewport?.height ?? window.innerHeight
  document.documentElement.style.setProperty('--app-height', `${viewportHeight}px`)
}

syncAppHeight()
window.addEventListener('resize', syncAppHeight, { passive: true })
window.visualViewport?.addEventListener('resize', syncAppHeight, { passive: true })
window.visualViewport?.addEventListener('scroll', syncAppHeight, { passive: true })

// 先執行 localStorage → IndexedDB 遷移，再啟動 App
migrateFromLocalStorage().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
