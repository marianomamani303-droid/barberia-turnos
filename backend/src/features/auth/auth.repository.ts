import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise'
import { pool } from '../../config/db.ts'

// ---------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------
export type Rol = 'cliente' | 'barbero' | 'admin'

// Lo que se puede mostrar del usuario (sin contraseña)
export interface Usuario {
  id: number
  nombre: string
  email: string
  rol: Rol
  creadoEn: Date
}

// Solo para el login: trae también el hash para compararlo con bcrypt
export interface UsuarioConContrasena extends Usuario {
  contrasenaHash: string
}

export interface NuevoUsuario {
  nombre: string
  email: string
  contrasenaHash: string // ya hasheada con bcrypt, NUNCA la contraseña real
}

// mysql2 necesita que las filas extiendan RowDataPacket para tiparlas
type FilaUsuario = Usuario & RowDataPacket
type FilaUsuarioConContrasena = UsuarioConContrasena & RowDataPacket

// ---------------------------------------------------------------------
// Consultas
// Todas usan "?" como lugar para los valores: mysql2 los escapa solo,
// así no hay inyección SQL. NUNCA metas los valores con ${...} en el SQL.
// ---------------------------------------------------------------------

// LOGIN: busca por email e incluye el hash de la contraseña
export async function buscarPorEmailConContrasena(email: string): Promise<UsuarioConContrasena | null> {
  const [filas] = await pool.execute<FilaUsuarioConContrasena[]>(
    `SELECT id, nombre, email, rol, creado_en AS creadoEn, contrasena AS contrasenaHash
       FROM usuarios
      WHERE email = ?
      LIMIT 1`,
    [email],
  )
  return filas[0] ?? null
}

// "¿QUIÉN SOY?" (/auth/yo): busca por el id que viene en el JWT, sin contraseña
export async function buscarPorId(id: number): Promise<Usuario | null> {
  const [filas] = await pool.execute<FilaUsuario[]>(
    `SELECT id, nombre, email, rol, creado_en AS creadoEn
       FROM usuarios
      WHERE id = ?
      LIMIT 1`,
    [id],
  )
  return filas[0] ?? null
}

// REGISTRO: avisa si el email ya está usado
export async function existeEmail(email: string): Promise<boolean> {
  const [filas] = await pool.execute<RowDataPacket[]>(
    'SELECT 1 FROM usuarios WHERE email = ? LIMIT 1',
    [email],
  )
  return filas.length > 0
}

// REGISTRO: guarda el usuario y devuelve el id que le asignó MySQL.
// Si dos personas se registran con el mismo email al mismo tiempo, MySQL
// tira un error con code 'ER_DUP_ENTRY' (el email es UNIQUE en la tabla).
export async function crear(usuario: NuevoUsuario): Promise<number> {
  const [resultado] = await pool.execute<ResultSetHeader>(
    'INSERT INTO usuarios (nombre, email, contrasena) VALUES (?, ?, ?)',
    [usuario.nombre, usuario.email, usuario.contrasenaHash],
  )
  return resultado.insertId
}
