import { Router } from 'express'
import { barberia } from '../../config/barberia.ts'
import { fechasCerradas } from '../bloqueos/bloqueos.service.ts'
import * as catalogo from './catalogo.repository.ts'

// Rutas de /api/catalogo (públicas, solo lectura)
const router = Router()

router.get('/', async (_req, res) => {
  const [servicios, barberos, cerradas] = await Promise.all([
    catalogo.listarServicios(true),
    catalogo.listarBarberos(true),
    fechasCerradas(),
  ])
  res.json({ servicios, barberos, reglas: { ...barberia, fechasCerradas: cerradas } })
})

export default router
