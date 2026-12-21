import { Router } from 'express'
import { ErrorHttp } from '../../utils/ErrorHttp.ts'
import { esMomento } from '../../utils/fechas.ts'
import { entero, objeto, texto } from '../../utils/validar.ts'
import { borrar } from './bloqueos.repository.ts'
import { afectados, bloquear, listar, validarRango } from './bloqueos.service.ts'

// Rutas de /api/panel/bloqueos (solo el jefe)
const router = Router()

function rango(b: Record<string, unknown>) {
  if (!esMomento(b.desde) || !esMomento(b.hasta)) throw new ErrorHttp(400, 'Las fechas no son válidas')
  return {
    desde: b.desde,
    hasta: b.hasta,
    barberoId: b.barberoId ? entero(b.barberoId, 'El barbero') : null,
  }
}

router.get('/', async (_req, res) => {
  res.json(await listar())
})

// Para avisar antes de guardar: ¿qué turnos quedarían adentro?
router.get('/afectados', async (req, res) => {
  const pedido = rango(req.query)
  validarRango(pedido.desde, pedido.hasta)
  res.json(await afectados(pedido))
})

router.post('/', async (req, res) => {
  const b = objeto(req.body)
  res.status(201).json(await bloquear({ ...rango(b), motivo: texto(b.motivo ?? '', 'El motivo', 0, 80) }))
})

router.delete('/:id', async (req, res) => {
  if (!(await borrar(entero(req.params.id, 'El bloqueo')))) throw new ErrorHttp(404, 'Ese bloqueo ya no existe')
  res.status(204).end()
})

export default router
