import type { CookieOptions, RequestHandler } from 'express'
import { env } from '../../config/env.ts'
import * as authService from './auth.service.ts'
import { validarLogin, validarRegistro } from './auth.validacion.ts'
import { usuarioActual } from '../../middlewares/sesion.ts'

// Opciones de la cookie del token (reusalas en el login)
export const opcionesCookie: CookieOptions = {
  httpOnly: true,                  // el JS del navegador no la puede leer
  sameSite: 'lax',                 // no viaja desde otros sitios
  secure: env.esProduccion,        // solo por HTTPS en producción
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 días, igual que el JWT
}

// POST /api/auth/registro
export const registro: RequestHandler = async (req, res) => {
  // 1. Validar datos
  const datos = validarRegistro(req.body)

  // 2. Registrar (bcrypt + JWT)
  const { token, usuario } = await authService.registrar(datos)

  // 3. Guardar el token en la cookie y responder el usuario
  res.cookie('token', token, opcionesCookie).status(201).json(usuario)
}

// POST /api/auth/login
export const login: RequestHandler = async (req, res) => {
  const { token, usuario } = await authService.iniciarSesion(validarLogin(req.body))
  res.cookie('token', token, opcionesCookie).json(usuario)
}

// GET /api/auth/yo → quién tiene la sesión iniciada
export const yo: RequestHandler = (_req, res) => {
  res.json(usuarioActual(res))
}

// POST /api/auth/logout
export const logout: RequestHandler = (_req, res) => {
  const { maxAge: _maxAge, ...opciones } = opcionesCookie
  res.clearCookie('token', opciones).status(204).end()
}
