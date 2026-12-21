import { useEffect, useState, type ReactNode } from 'react'
import { EVENTO_SESION_VENCIDA } from '../../../compartido/api'
import type { Usuario } from '../../../compartido/tipos'
import { quienSoy } from '../services/auth.api'
import { ContextoSesion } from '../sesion'

function ProveedorSesion({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [cargando, setCargando] = useState(true)

  // Al abrir la página le pregunta al backend si la cookie sigue sirviendo
  useEffect(() => {
    let vigente = true
    quienSoy()
      .then((u) => vigente && setUsuario(u))
      .catch(() => {}) // sin sesión
      .finally(() => vigente && setCargando(false))

    const vencida = () => setUsuario(null)
    window.addEventListener(EVENTO_SESION_VENCIDA, vencida)
    return () => {
      vigente = false
      window.removeEventListener(EVENTO_SESION_VENCIDA, vencida)
    }
  }, [])

  return <ContextoSesion value={{ usuario, cargando, setUsuario }}>{children}</ContextoSesion>
}

export default ProveedorSesion
