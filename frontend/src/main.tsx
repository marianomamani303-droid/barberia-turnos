import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './app/App.css'
import App from './app/App.tsx'
import LimiteErrores from './app/limiteerrores.tsx'
import ProveedorSesion from './features/auth/componentes/proveedorsesion.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <LimiteErrores>
        <ProveedorSesion>
          <App />
        </ProveedorSesion>
      </LimiteErrores>
    </BrowserRouter>
  </StrictMode>,
)