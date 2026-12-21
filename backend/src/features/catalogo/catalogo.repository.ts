import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise'
import { pool } from '../../config/db.ts'

export interface DatosServicio {
  nombre: string
  duracion: number // minutos
  precio: number   // pesos
  activo: boolean
}
export interface DatosBarbero {
  nombre: string
  especialidad: string
  activo: boolean
}
export type Servicio = DatosServicio & { id: number }
export type Barbero = DatosBarbero & { id: number }

// MySQL devuelve los BOOLEAN como 0 o 1
const conActivo = <T extends RowDataPacket>(fila: T) => ({ ...fila, activo: Boolean(fila.activo) })

export async function listarServicios(soloActivos: boolean): Promise<Servicio[]> {
  const [filas] = await pool.query<(Servicio & RowDataPacket)[]>(
    `SELECT id, nombre, duracion, precio, activo FROM servicios
      ${soloActivos ? 'WHERE activo' : ''} ORDER BY activo DESC, id`,
  )
  return filas.map(conActivo)
}

export async function listarBarberos(soloActivos: boolean): Promise<Barbero[]> {
  const [filas] = await pool.query<(Barbero & RowDataPacket)[]>(
    `SELECT id, nombre, especialidad, activo FROM barberos
      ${soloActivos ? 'WHERE activo' : ''} ORDER BY activo DESC, id`,
  )
  return filas.map(conActivo)
}

export async function crearServicio(s: DatosServicio): Promise<number> {
  const [r] = await pool.execute<ResultSetHeader>(
    'INSERT INTO servicios (nombre, duracion, precio, activo) VALUES (?, ?, ?, ?)',
    [s.nombre, s.duracion, s.precio, s.activo],
  )
  return r.insertId
}

export async function editarServicio(id: number, s: DatosServicio): Promise<boolean> {
  const [r] = await pool.execute<ResultSetHeader>(
    'UPDATE servicios SET nombre = ?, duracion = ?, precio = ?, activo = ? WHERE id = ?',
    [s.nombre, s.duracion, s.precio, s.activo, id],
  )
  return r.affectedRows > 0
}

export async function crearBarbero(b: DatosBarbero): Promise<number> {
  const [r] = await pool.execute<ResultSetHeader>(
    'INSERT INTO barberos (nombre, especialidad, activo) VALUES (?, ?, ?)',
    [b.nombre, b.especialidad, b.activo],
  )
  return r.insertId
}

export async function editarBarbero(id: number, b: DatosBarbero): Promise<boolean> {
  const [r] = await pool.execute<ResultSetHeader>(
    'UPDATE barberos SET nombre = ?, especialidad = ?, activo = ? WHERE id = ?',
    [b.nombre, b.especialidad, b.activo, id],
  )
  return r.affectedRows > 0
}
