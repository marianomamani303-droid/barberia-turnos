import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { env } from './config/env.ts'
import { pool } from './config/db.ts'
import { rutaNoEncontrada } from './middlewares/rutaNoEncontrada.ts'
import { manejoErrores } from './middlewares/manejoErrores.ts'
import { requiereRol, requiereSesion } from './middlewares/sesion.ts'
import authRutas from './features/auth/auth.rutas.ts'
import catalogoRutas from './features/catalogo/catalogo.rutas.ts'
import turnosRutas from './features/turnos/turnos.rutas.ts'
import panelRutas from './features/panel/panel.rutas.ts'

export const app = express()

// Detrás del proxy del hosting, la IP real del visitante viene en X-Forwarded-For
if (env.esProduccion) app.set('trust proxy', 1)

// --- Middlewares globales ---
app.use(helmet({ contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } } })) // cabeceras de seguridad
app.use(cors({ origin: env.origenFrontend, credentials: true })) // deja pasar al frontend con cookies
app.use(express.json())  // lee el body en JSON → req.body
app.use(cookieParser())  // lee las cookies → req.cookies

// --- Ruta de prueba: confirma que el servidor y la base de datos andan ---
app.get('/api/salud', async (_req, res) => {
  await pool.query('SELECT 1')
  res.json({ estado: 'ok', baseDeDatos: 'conectada' })
})

// --- Rutas de cada funcionalidad ---
app.use('/api/auth', authRutas)
app.use('/api/catalogo', catalogoRutas) // público: la página principal muestra los precios
app.use('/api/turnos', requiereSesion, requiereRol('cliente'), turnosRutas)
app.use('/api/panel', requiereSesion, requiereRol('admin'), panelRutas) // solo el jefe

app.use('/api', rutaNoEncontrada)

// --- En producción y en la demo, este mismo servidor entrega la web ya compilada ---
const web = fileURLToPath(new URL('../../frontend/dist', import.meta.url))
if (env.sirveWeb && existsSync(web)) {
  app.use(express.static(web))
  app.get('/{*ruta}', (_req, res) => res.sendFile('index.html', { root: web })) // las rutas las maneja React
}

// --- Siempre al final ---
app.use(rutaNoEncontrada)
app.use(manejoErrores)
