// Convierte en jefe (rol admin) a una cuenta que ya se registró en la web.
// Uso: npm run crear-jefe --prefix backend -- email@ejemplo.com
import type { ResultSetHeader } from 'mysql2/promise'
import { pool } from '../src/config/db.ts'

const email = process.argv[2]?.trim().toLowerCase()
if (!email) {
  console.error('Falta el email. Uso: npm run crear-jefe --prefix backend -- email@ejemplo.com')
  process.exit(1)
}

const [resultado] = await pool.execute<ResultSetHeader>(
  "UPDATE usuarios SET rol = 'admin' WHERE email = ?",
  [email],
)
await pool.end()

if (resultado.affectedRows === 0) {
  console.error(`❌ No hay ninguna cuenta con el email ${email}. Registrala primero en la web.`)
  process.exit(1)
}
console.log(`✅ ${email} ahora es jefe`)
