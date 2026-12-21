import { rateLimit } from 'express-rate-limit'

// Frena a quien prueba contraseñas al voleo: 10 intentos FALLIDOS cada 15 minutos
export const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { mensaje: 'Demasiados intentos. Esperá 15 minutos y probá de nuevo.' },
})

// Frena la creación de cuentas en masa desde un mismo lugar
export const limiteRegistro = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { mensaje: 'Se crearon muchas cuentas desde acá. Probá de nuevo en una hora.' },
})
