import { ErrorHttp } from '../../utils/ErrorHttp.ts'

export interface DatosRegistro {
  nombre: string
  email: string
  contrasena: string
}
export interface DatosLogin {
  email: string
  contrasena: string
}

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Validar registro
export function validarRegistro(body: unknown): DatosRegistro {
  // 1. Que llegue un objeto
  if (typeof body !== 'object' || body === null) {
    throw new ErrorHttp(400, 'Faltan los datos del registro')
  }
  const { nombre, email, contrasena } = body as Record<string, unknown>

  // 2. Que sean textos
  if (typeof nombre !== 'string' || typeof email !== 'string' || typeof contrasena !== 'string') {
    throw new ErrorHttp(400, 'Nombre, email y contraseña son obligatorios')
  }

  // 3. Limpiar (el email en minúsculas; la contraseña no se toca)
  const nombreLimpio = nombre.trim()
  const emailLimpio = email.trim().toLowerCase()

  // 4. Reglas de cada campo
  if (nombreLimpio.length < 2 || nombreLimpio.length > 100) {
    throw new ErrorHttp(400, 'El nombre debe tener entre 2 y 100 caracteres')
  }
  if (!EMAIL_VALIDO.test(emailLimpio) || emailLimpio.length > 255) {
    throw new ErrorHttp(400, 'El email no es válido')
  }
  if (contrasena.length < 8) {
    throw new ErrorHttp(400, 'La contraseña debe tener al menos 8 caracteres')
  }
  if (Buffer.byteLength(contrasena, 'utf8') > 72) { // bcrypt ignora lo que pasa de 72 bytes
    throw new ErrorHttp(400, 'La contraseña es demasiado larga (máximo 72 caracteres)')
  }

  return { nombre: nombreLimpio, email: emailLimpio, contrasena }
}

// Validar login
export function validarLogin(body: unknown): DatosLogin {
  const { email, contrasena } = (body ?? {}) as Record<string, unknown>
  if (typeof email !== 'string' || typeof contrasena !== 'string' || !email.trim() || !contrasena) {
    throw new ErrorHttp(400, 'Email y contraseña son obligatorios')
  }
  return { email: email.trim().toLowerCase(), contrasena }
}
