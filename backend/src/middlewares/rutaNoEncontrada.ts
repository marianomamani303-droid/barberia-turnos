import type { RequestHandler } from 'express'

// Si ninguna ruta respondió, llega acá
export const rutaNoEncontrada: RequestHandler = (req, res) => {
  res.status(404).json({ mensaje: `No existe la ruta ${req.method} ${req.originalUrl}` })
}
