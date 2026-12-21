import { readFile } from 'node:fs/promises'
import mysql from 'mysql2/promise'
import { env } from '../src/config/env.ts'

export function conectar() {
  return mysql.createConnection({
    host: env.db.host,
    port: env.db.puerto,
    user: env.db.usuario,
    password: env.db.contrasena,
    charset: 'utf8mb4',
    multipleStatements: true,
  })
}

// Corre database/schema.sql sobre la base de DB_NOMBRE. No borra nada: solo crea lo que falta.
export async function crearTablas() {
  const archivo = await readFile(new URL('../database/schema.sql', import.meta.url), 'utf8')
  const conexion = await conectar()
  await conexion.query(archivo.replaceAll('barberia_turnos', env.db.nombre))
  await conexion.end()
}
