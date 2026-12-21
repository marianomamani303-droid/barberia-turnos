import type { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise'
import { pool } from '../../config/db.ts'

export interface DatosBloqueo {
  barberoId: number | null // null: toda la barbería
  desde: string            // "2026-12-25T00:00"
  hasta: string            // no incluido
  motivo: string
}
export type Bloqueo = DatosBloqueo & { id: number; barbero: string | null }

const SELECT_BLOQUEO = `
  SELECT q.id, q.barbero_id AS barberoId, b.nombre AS barbero, q.motivo,
         DATE_FORMAT(q.desde, '%Y-%m-%dT%H:%i') AS desde,
         DATE_FORMAT(q.hasta, '%Y-%m-%dT%H:%i') AS hasta
    FROM bloqueos q
    LEFT JOIN barberos b ON b.id = q.barbero_id`

// Los que se pisan con [desde, hasta). Con barberoId: los suyos y los de toda la barbería.
export async function bloqueosEntre(
  desde: string,
  hasta: string,
  barberoId?: number,
  conexion: Pick<PoolConnection, 'execute'> = pool,
): Promise<Bloqueo[]> {
  const [filas] = await conexion.execute<(Bloqueo & RowDataPacket)[]>(
    `${SELECT_BLOQUEO} WHERE q.desde < ? AND q.hasta > ?
      ${barberoId ? 'AND (q.barbero_id IS NULL OR q.barbero_id = ?)' : ''} ORDER BY q.desde, q.id`,
    barberoId ? [hasta, desde, barberoId] : [hasta, desde],
  )
  return filas
}

export async function listarVigentes(ahora: string): Promise<Bloqueo[]> {
  const [filas] = await pool.execute<(Bloqueo & RowDataPacket)[]>(
    `${SELECT_BLOQUEO} WHERE q.hasta > ? ORDER BY q.desde, q.id`,
    [ahora],
  )
  return filas
}

// Espera a que terminen las reservas en curso de esos barberos (que usan el
// mismo candado): así ningún turno se cuela mientras se guarda el bloqueo.
export async function crear(b: DatosBloqueo): Promise<number> {
  const conexion = await pool.getConnection()
  try {
    await conexion.beginTransaction()
    await conexion.execute(
      `SELECT id FROM barberos ${b.barberoId ? 'WHERE id = ?' : ''} ORDER BY id FOR UPDATE`,
      b.barberoId ? [b.barberoId] : [],
    )
    const [r] = await conexion.execute<ResultSetHeader>(
      'INSERT INTO bloqueos (barbero_id, desde, hasta, motivo) VALUES (?, ?, ?, ?)',
      [b.barberoId, b.desde, b.hasta, b.motivo],
    )
    await conexion.commit()
    return r.insertId
  } catch (error) {
    await conexion.rollback()
    throw error
  } finally {
    conexion.release()
  }
}

export async function borrar(id: number): Promise<boolean> {
  const [r] = await pool.execute<ResultSetHeader>('DELETE FROM bloqueos WHERE id = ?', [id])
  return r.affectedRows > 0
}
