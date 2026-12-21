// Uso: npm run crear-tablas --prefix backend
import { env } from '../src/config/env.ts'
import { crearTablas } from './tablas.ts'

await crearTablas()
console.log(`✅ Tablas listas en "${env.db.nombre}"`)
