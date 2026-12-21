import type { RequestHandler, Response } from 'express'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.ts'
import { ErrorHttp } from '../utils/ErrorHttp.ts'
import { buscarPorId } from '../features/auth/auth.repository.ts'
import type { Rol, Usuario } from '../features/auth/auth.repository.ts'

// Deja pasar solo si hay una sesión válida. Busca el usuario en la base en
// cada pedido: si le cambiás el rol o lo borrás, se aplica al instante.
export const requiereSesion: RequestHandler = async (req, res, next) => {
  const token: unknown = req.cookies?.token
  let id = NaN
  try {
    const datos = jwt.verify(String(token ?? ''), env.jwtSecreto, { algorithms: ['HS256'] })
    if (typeof datos === 'object') id = Number(datos.sub)
  } catch {
    // token vencido, falso o ausente: cae en el 401 de abajo
  }

  const usuario = Number.isInteger(id) ? await buscarPorId(id) : null
  if (!usuario) throw new ErrorHttp(401, 'Tenés que iniciar sesión')

  res.locals.usuario = usuario
  next()
}

// Va siempre después de requiereSesion
export function requiereRol(rol: Rol): RequestHandler {
  return (_req, res, next) => {
    if (usuarioActual(res).rol !== rol) throw new ErrorHttp(403, 'No tenés permiso para entrar acá')
    next()
  }
}

export const usuarioActual = (res: Response): Usuario => res.locals.usuario as Usuario
