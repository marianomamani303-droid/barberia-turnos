import { pedir } from '../../../compartido/api'
import type { Usuario } from '../../../compartido/tipos'

export const enviarDatosRegistro = (nombre: string, email: string, contrasena: string) =>
  pedir<Usuario>('/auth/registro', 'POST', { nombre, email, contrasena })

export const enviarDatosLogin = (email: string, contrasena: string) =>
  pedir<Usuario>('/auth/login', 'POST', { email, contrasena })

export const quienSoy = () => pedir<Usuario>('/auth/yo')

export const cerrarSesion = () => pedir<null>('/auth/logout', 'POST')
