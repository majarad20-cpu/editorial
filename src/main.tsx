import { createRoot } from 'react-dom/client'
import { App } from './App'
import { menuEcosistema } from './ecosistema'
import './fuentes'
import './estilos.css'
import './ecosistema.css'

menuEcosistema('Editorial')
createRoot(document.getElementById('raiz')!).render(<App />)
