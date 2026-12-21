import { app } from './app.ts'
import { env } from './config/env.ts'
import { probarConexion } from './config/db.ts'

// 1. Primero confirma que la base de datos responde
try {
  await probarConexion()
  console.log(`✅ Conectado a MySQL: base "${env.db.nombre}" en ${env.db.host}:${env.db.puerto}`)
} catch (error) {
  console.error('❌ No se pudo conectar a MySQL. ¿Está prendido MySQL en XAMPP?')
  console.error(error)
  process.exit(1)
}

// 2. Después levanta el servidor
app.listen(env.puerto, () => {
  console.log(`🚀 Servidor escuchando en http://localhost:${env.puerto}`)
})
