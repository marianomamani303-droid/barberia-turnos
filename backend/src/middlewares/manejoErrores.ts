import type { ErrorRequestHandler } from 'express'

// Atrapa cualquier error que se tire en una ruta (Express 5 también atrapa
// los de funciones async) y responde siempre con el mismo formato JSON.
// Para mandar un error con otro código: const error = Object.assign(new Error('...'), { status: 409 }); throw error
export const manejoErrores: ErrorRequestHandler = (error, _req, res, _next) => {
  const status: number = error.status ?? 500
  const jsonRoto = error.type === 'entity.parse.failed'

  if (status === 500) {
    console.error(error)
  }

  res.status(status).json({
    mensaje: status === 500 ? 'Error interno del servidor' : jsonRoto ? 'El pedido no tiene un JSON válido' : error.message,
  })
}
