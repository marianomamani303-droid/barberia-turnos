import { Navigate, Outlet, useLocation } from 'react-router'
import type { Rol } from '../../../compartido/tipos'
import Cargando from '../../dashboard/cargando'
import { inicioDe, useSesion } from '../sesion'

// Solo deja ver las rutas de adentro si el usuario tiene ese rol.
// Esto es comodidad para la pantalla: los datos los protege el backend.
export function RutaProtegida({ rol }: { rol: Rol }) {
  const { usuario, cargando } = useSesion()
  const { pathname } = useLocation()

  if (cargando) return <Cargando pantalla />
  if (!usuario) return <Navigate to="/login" replace state={{ desde: pathname }} />
  if (usuario.rol !== rol) return <Navigate to={inicioDe(usuario.rol)} replace />
  return <Outlet />
}

// Login y registro: si ya entraste, te lleva a tu dashboard
export function SoloVisitas() {
  const { usuario, cargando } = useSesion()
  const { state } = useLocation()

  if (cargando) return <Cargando pantalla />
  if (usuario) return <Navigate to={state?.desde ?? inicioDe(usuario.rol)} replace />
  return <Outlet />
}
