import { Router } from 'express'
import { requiereSesion } from '../../middlewares/sesion.ts'
import { limiteLogin, limiteRegistro } from '../../middlewares/limites.ts'
import * as authController from './auth.controller.ts'

// Rutas de /api/auth
const router = Router()

router.post('/registro', limiteRegistro, authController.registro)

router.post('/login', limiteLogin, authController.login)
router.post('/logout', authController.logout)
router.get('/yo', requiereSesion, authController.yo)

export default router
