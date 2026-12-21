import { Router } from 'express'
import { usuarioActual } from '../../middlewares/sesion.ts'
import { ErrorHttp } from '../../utils/ErrorHttp.ts'
import { esFecha, esMomento } from '../../utils/fechas.ts'
import { entero, objeto } from '../../utils/validar.ts'
import { listarPorCliente } from './turnos.repository.ts'
import * as turnosService from './turnos.service.ts'

// Rutas de /api/turnos. app.ts ya exige sesión de cliente, y el id del cliente
// sale siempre de la sesión: nadie puede ver ni tocar turnos ajenos.
const router = Router()

function momento(valor: unknown): string {
  if (!esMomento(valor)) throw new ErrorHttp(400, 'El horario no es válido')
  return valor
}

router.get('/mios', async (_req, res) => {
  res.json(await listarPorCliente(usuarioActual(res).id))
})

// ?fecha=2026-12-21&barberoId=1&servicioId=2   o   ?fecha=2026-12-21&turnoId=5
router.get('/disponibles', async (req, res) => {
  const { fecha, barberoId, servicioId, turnoId } = req.query
  if (!esFecha(fecha)) throw new ErrorHttp(400, 'La fecha no es válida')
  const busqueda = turnoId
    ? { fecha, barberoId: 0, servicioId: 0, turnoId: entero(turnoId, 'El turno') }
    : { fecha, barberoId: entero(barberoId, 'El barbero'), servicioId: entero(servicioId, 'El servicio') }
  res.json(await turnosService.disponibles(usuarioActual(res).id, busqueda))
})

router.post('/', async (req, res) => {
  const body = objeto(req.body)
  const turno = await turnosService.reservar(usuarioActual(res).id, {
    barberoId: entero(body.barberoId, 'El barbero'),
    servicioId: entero(body.servicioId, 'El servicio'),
    inicio: momento(body.inicio),
  })
  res.status(201).json(turno)
})

router.patch('/:id/reprogramar', async (req, res) => {
  const inicio = momento(objeto(req.body).inicio)
  res.json(await turnosService.reprogramar(usuarioActual(res).id, entero(req.params.id, 'El turno'), inicio))
})

router.patch('/:id/cancelar', async (req, res) => {
  res.json(await turnosService.cancelar(usuarioActual(res).id, entero(req.params.id, 'El turno')))
})

export default router
