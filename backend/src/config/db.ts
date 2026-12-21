import mysql from 'mysql2/promise'
import { env } from './env.ts'

// Pool de conexiones: un grupo de conexiones abiertas que se reutilizan.
// Lo importás en tus repositorios/modelos y hacés: await pool.query(...)
export const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.puerto,
  user: env.db.usuario,
  password: env.db.contrasena,
  database: env.db.nombre,
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
})

// Se usa al arrancar el servidor para avisar si la base no responde
export async function probarConexion() {
  const conexion = await pool.getConnection()
  try {
    await conexion.ping()
  } finally {
    conexion.release()
  }
}
