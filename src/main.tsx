import '@fontsource-variable/figtree'
import '@fontsource-variable/schibsted-grotesk'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './styles.css'

createRoot(document.getElementById('root')!).render(<App />)

if (import.meta.env.PROD) navigator.serviceWorker?.register('./sw.js').catch(() => {})
