import { Suspense } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { cerrarSesion } from '../auth/services/auth.api'
import { useSesion } from '../auth/sesion'
import { avisar } from './avisar'
import Avisos from './avisos'
import Cargando from './cargando'
import Icono, { type NombreIcono } from './icono'
import './dashboard.css'

export interface Seccion {
  a: string
  texto: string
  icono: NombreIcono
}

// Menú al costado en la compu, barra abajo en el celular
function Layout({ secciones, etiqueta }: { secciones: Seccion[]; etiqueta: string }) {
  const { usuario, setUsuario } = useSesion()
  const { pathname } = useLocation()

  const salir = async () => {
    try {
      await cerrarSesion()
      setUsuario(null) // RutaProtegida lo lleva al login
    } catch (e) {
      avisar((e as Error).message, 'error')
    }
  }

  return (
    <div className="dash">
      <aside className="dash__lateral">
        <Link to="/" className="dash__marca">
          <span aria-hidden="true">✂</span> Barbería
        </Link>
        <nav className="dash__nav" aria-label={etiqueta}>
          {secciones.map((s) => (
            <NavLink key={s.a} to={s.a} end className="dash__link">
              <Icono nombre={s.icono} />
              <span>{s.texto}</span>
            </NavLink>
          ))}
        </nav>
        <div className="dash__usuario">
          <span className="dash__avatar" aria-hidden="true">{usuario?.nombre.charAt(0)}</span>
          <span className="dash__nombre">
            <strong>{usuario?.nombre}</strong>
            <small>{etiqueta}</small>
          </span>
          <button type="button" className="dash__salir" onClick={salir} aria-label="Cerrar sesión" title="Cerrar sesión">
            <Icono nombre="salir" />
          </button>
        </div>
      </aside>

      {/* key: cada sección entra con su animación */}
      <main key={pathname} className="dash__contenido">
        <Suspense fallback={<Cargando />}>
          <Outlet />
        </Suspense>
      </main>
      <Avisos />
    </div>
  )
}

export default Layout
