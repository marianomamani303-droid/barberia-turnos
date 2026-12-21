import type { RowDataPacket } from 'mysql2/promise'
import { pool } from '../../config/db.ts'

export interface ResumenCliente {
  id: number
  nombre: string
  email: string
  visitas: number
  gastado: number
  ausencias: number
  cancelados: number
  ultimaVisita: string | null
}

export async function listarClientes(): Promise<ResumenCliente[]> {
  const [filas] = await pool.query<(ResumenCliente & RowDataPacket)[]>(
    `SELECT u.id, u.nombre, u.email,
            COUNT(CASE WHEN t.estado = 'completado' THEN 1 END) AS visitas,
            CAST(COALESCE(SUM(CASE WHEN t.estado = 'completado' THEN t.precio END), 0) AS DOUBLE) AS gastado,
            COUNT(CASE WHEN t.estado = 'ausente' THEN 1 END) AS ausencias,
            COUNT(CASE WHEN t.estado = 'cancelado' THEN 1 END) AS cancelados,
            DATE_FORMAT(MAX(CASE WHEN t.estado = 'completado' THEN t.inicio END), '%Y-%m-%dT%H:%i') AS ultimaVisita
       FROM usuarios u
       LEFT JOIN turnos t ON t.cliente_id = u.id
      WHERE u.rol = 'cliente'
      GROUP BY u.id, u.nombre, u.email
      ORDER BY visitas DESC, u.nombre`,
  )
  return filas
}
