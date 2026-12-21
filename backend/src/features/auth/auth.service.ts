import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { env } from '../../config/env.ts'
import { ErrorHttp } from '../../utils/ErrorHttp.ts'
import * as authRepository from './auth.repository.ts'
import type { Usuario } from './auth.repository.ts'
import type { DatosLogin, DatosRegistro } from './auth.validacion.ts'

const RONDAS_BCRYPT = 10

// Token JWT (lo usa el registro, y lo podés reusar en el login)
export function crearToken(usuario: Usuario): string {
  return jwt.sign(
    { sub: String(usuario.id), rol: usuario.rol }, // sub tiene que ser string
    env.jwtSecreto,
    { expiresIn: '7d' },
  )
}

// Registro
export async function registrar(datos: DatosRegistro): Promise<{ token: string; usuario: Usuario }> {
  // 1. Email repetido
  if (await authRepository.existeEmail(datos.email)) {
    throw new ErrorHttp(409, 'Ya existe una cuenta con ese email')
  }

  // 2. Hashear la contraseña (bcrypt)
  const contrasenaHash = await bcrypt.hash(datos.contrasena, RONDAS_BCRYPT)

  // 3. Guardar en la base
  let id: number
  try {
    id = await authRepository.crear({ nombre: datos.nombre, email: datos.email, contrasenaHash })
  } catch (error) {
    // Dos registros con el mismo email al mismo tiempo
    if ((error as { code?: string }).code === 'ER_DUP_ENTRY') {
      throw new ErrorHttp(409, 'Ya existe una cuenta con ese email')
    }
    throw error
  }

  // 4. Traer el usuario creado (sin contraseña)
  const usuario = await authRepository.buscarPorId(id)
  if (!usuario) throw new Error('No se encontró el usuario recién creado')

  // 5. Crear el token (JWT): queda con la sesión iniciada
  const token = crearToken(usuario)

  return { token, usuario }
}

// Hash de relleno: si el email no existe igual se compara contra algo, así la
// respuesta tarda lo mismo y no se puede adivinar qué emails están registrados.
const HASH_RELLENO = bcrypt.hashSync('sin-usuario', RONDAS_BCRYPT)

// Login
export async function iniciarSesion(datos: DatosLogin): Promise<{ token: string; usuario: Usuario }> {
  const encontrado = await authRepository.buscarPorEmailConContrasena(datos.email)
  const coincide = await bcrypt.compare(datos.contrasena, encontrado?.contrasenaHash ?? HASH_RELLENO)

  // Mismo mensaje para los dos casos, a propósito
  if (!encontrado || !coincide) throw new ErrorHttp(401, 'Email o contraseña incorrectos')

  const { contrasenaHash: _hash, ...usuario } = encontrado // el hash nunca sale del service
  return { token: crearToken(usuario), usuario }
}
