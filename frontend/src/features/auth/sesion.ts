import { createContext, useContext } from 'react'
import type { Rol, Usuario } from '../../compartido/tipos'

interface Sesion {
  usuario: Usuario | null
  cargando: boolean // todavía no sabemos si hay sesión
  setUsuario: (usuario: Usuario | null) => void
}

export const ContextoSesion = createContext<Sesion | null>(null)

export function useSesion(): Sesion {
  const sesion = useContext(ContextoSesion)
  if (!sesion) throw new Error('useSesion se usa adentro de <ProveedorSesion>')
  return sesion
}

// A dónde va cada uno después de entrar
export function inicioDe(rol: Rol): string {
  if (rol === 'admin') return '/panel'
  if (rol === 'cliente') return '/mi-cuenta'
  return '/'
}
