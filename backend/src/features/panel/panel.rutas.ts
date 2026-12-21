import { Router } from 'express'
import { ErrorHttp } from '../../utils/ErrorHttp.ts'
import { ahora, esFecha, esMomento, sumarDias } from '../../utils/fechas.ts'
import { booleano, entero, objeto, texto } from '../../utils/validar.ts'
import { bloqueosEntre } from '../bloqueos/bloqueos.repository.ts'
import bloqueosRutas from '../bloqueos/bloqueos.rutas.ts'
import * as catalogo from '../catalogo/catalogo.repository.ts'
import type { DatosBarbero, DatosServicio } from '../catalogo/catalogo.repository.ts'
import * as turnos from '../turnos/turnos.repository.ts'
import { anotarComoJefe, cambiarEstadoComoJefe, disponiblesComoJefe, moverComoJefe } from '../turnos/turnos.service.ts'
import { estadisticas } from './estadisticas.service.ts'
import type { Periodo } from './estadisticas.service.ts'
import { listarClientes } from './panel.repository.ts'

// Rutas de /api/panel. app.ts ya exige sesión de jefe (rol admin).
const router = Router()

router.use('/bloqueos', bloqueosRutas)

// --- Agenda ---
router.get('/turnos', async (req, res) => {
  const { fecha } = req.query
  if (!esFecha(fecha)) throw new ErrorHttp(400, 'La fecha no es válida')
  const [delDia, sinCerrar, bloqueos] = await Promise.all([
    turnos.listarEntre(fecha, sumarDias(fecha, 1)),
    turnos.listarSinCerrar(ahora()),
    bloqueosEntre(`${fecha}T00:00`, `${sumarDias(fecha, 1)}T00:00`),
  ])
  res.json({ turnos: delDia, sinCerrar, bloqueos })
})

// --- Turnos: buscar, anotar y mover ---
function momento(valor: unknown): string {
  if (!esMomento(valor)) throw new ErrorHttp(400, 'Elegí un horario')
  return valor
}

// ?vista=proximos&texto=juan&barberoId=1&fecha=2026-12-22&pagina=0
router.get('/turnos/buscar', async (req, res) => {
  const { vista: pedida, texto: buscado, barberoId, fecha, pagina } = req.query
  const vista = turnos.VISTAS.find((v) => v === pedida)
  if (!vista) throw new ErrorHttp(400, 'La vista no es válida')
  if (fecha && !esFecha(fecha)) throw new ErrorHttp(400, 'La fecha no es válida')
  const busqueda = {
    vista,
    texto: texto(buscado ?? '', 'La búsqueda', 0, 100),
    barberoId: barberoId ? entero(barberoId, 'El barbero') : undefined,
    fecha: fecha ? String(fecha) : undefined,
    pagina: pagina ? entero(pagina, 'La página', 0, 100_000) : 0,
  }
  res.json({ ...(await turnos.buscarTurnos(busqueda, ahora())), porPagina: turnos.POR_PAGINA })
})

router.get('/disponibles', async (req, res) => {
  const { fecha, barberoId, servicioId, turnoId, clienteId } = req.query
  if (!esFecha(fecha)) throw new ErrorHttp(400, 'La fecha no es válida')
  res.json(
    await disponiblesComoJefe({
      fecha,
      barberoId: entero(barberoId, 'El barbero'),
      servicioId: servicioId ? entero(servicioId, 'El servicio') : undefined,
      turnoId: turnoId ? entero(turnoId, 'El turno') : undefined,
      clienteId: clienteId ? entero(clienteId, 'El cliente') : undefined,
    }),
  )
})

// { clienteId } si tiene cuenta, o { nombre, telefono } si no
router.post('/turnos', async (req, res) => {
  const b = objeto(req.body)
  const quien = b.clienteId
    ? { clienteId: entero(b.clienteId, 'El cliente') }
    : {
        clienteId: null,
        nombre: texto(b.nombre, 'El nombre', 2, 100),
        telefono: texto(b.telefono ?? '', 'El teléfono', 0, 30),
      }
  const turno = await anotarComoJefe({
    ...quien,
    barberoId: entero(b.barberoId, 'El barbero'),
    servicioId: entero(b.servicioId, 'El servicio'),
    inicio: momento(b.inicio),
  })
  res.status(201).json(turno)
})

router.patch('/turnos/:id/mover', async (req, res) => {
  const b = objeto(req.body)
  res.json(await moverComoJefe(entero(req.params.id, 'El turno'), entero(b.barberoId, 'El barbero'), momento(b.inicio)))
})

const ESTADOS = ['confirmado', 'completado', 'ausente', 'cancelado'] as const

router.patch('/turnos/:id/estado', async (req, res) => {
  const estado = ESTADOS.find((e) => e === objeto(req.body).estado)
  if (!estado) throw new ErrorHttp(400, 'El estado no es válido')
  res.json(await cambiarEstadoComoJefe(entero(req.params.id, 'El turno'), estado))
})

// --- Estadísticas ---
const PERIODOS: Periodo[] = ['dia', 'semana', 'mes']

router.get('/estadisticas', async (req, res) => {
  const periodo = PERIODOS.find((p) => p === req.query.periodo)
  if (!periodo) throw new ErrorHttp(400, 'El período no es válido')
  res.json(await estadisticas(periodo))
})

// --- Clientes ---
router.get('/clientes', async (_req, res) => {
  res.json(await listarClientes())
})

router.get('/clientes/:id/turnos', async (req, res) => {
  res.json(await turnos.listarPorCliente(entero(req.params.id, 'El cliente')))
})

// --- Servicios y barberos (incluye los desactivados) ---
router.get('/catalogo', async (_req, res) => {
  const [servicios, barberos] = await Promise.all([
    catalogo.listarServicios(false),
    catalogo.listarBarberos(false),
  ])
  res.json({ servicios, barberos })
})

function validarServicio(body: unknown): DatosServicio {
  const b = objeto(body)
  return {
    nombre: texto(b.nombre, 'El nombre', 2, 80),
    duracion: entero(b.duracion, 'La duración (entre 5 y 240 minutos)', 5, 240),
    precio: entero(b.precio, 'El precio', 0, 10_000_000),
    activo: booleano(b.activo, 'El estado'),
  }
}

function validarBarbero(body: unknown): DatosBarbero {
  const b = objeto(body)
  return {
    nombre: texto(b.nombre, 'El nombre', 2, 60),
    especialidad: texto(b.especialidad, 'La especialidad', 0, 80),
    activo: booleano(b.activo, 'El estado'),
  }
}

router.post('/servicios', async (req, res) => {
  const datos = validarServicio(req.body)
  res.status(201).json({ id: await catalogo.crearServicio(datos), ...datos })
})

router.put('/servicios/:id', async (req, res) => {
  const id = entero(req.params.id, 'El servicio')
  const datos = validarServicio(req.body)
  if (!(await catalogo.editarServicio(id, datos))) throw new ErrorHttp(404, 'No existe ese servicio')
  res.json({ id, ...datos })
})

router.post('/barberos', async (req, res) => {
  const datos = validarBarbero(req.body)
  res.status(201).json({ id: await catalogo.crearBarbero(datos), ...datos })
})

router.put('/barberos/:id', async (req, res) => {
  const id = entero(req.params.id, 'El barbero')
  const datos = validarBarbero(req.body)
  if (!(await catalogo.editarBarbero(id, datos))) throw new ErrorHttp(404, 'No existe ese barbero')
  res.json({ id, ...datos })
})

export default router
