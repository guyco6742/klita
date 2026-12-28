import '@fontsource-variable/rubik/wght.css'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './styles.css'

createRoot(document.getElementById('root')!).render(<App />)

// גרסה חדשה נכנסה לתוקף: טוענים מחדש, אבל לא באמצע הקלדה
if (navigator.serviceWorker?.controller) {
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    const typing = () => document.activeElement?.matches('input:not([type=radio], [type=checkbox]), textarea')
    if (!typing()) location.reload()
    else setInterval(() => { if (!typing()) location.reload() }, 2000)
  }, { once: true })
}
