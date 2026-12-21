import assert from 'node:assert/strict'
import { test } from 'node:test'
import { preparar } from './preparar.ts'

const { pedir, crearCliente, crearJefe, insertarTurno, dia, fechas } = await preparar('panel')
const ana = await crearCliente('ána')
const jefe = await crearJefe()
const anotar = (datos: object) =>
  pedir('POST', '/panel/turnos', jefe.cookie, { barberoId: 1, servicioId: 1, inicio: `${dia}T10:00`, ...datos })
const buscar = async (consulta: string) => (await pedir('GET', `/panel/turnos/buscar?${consulta}`, jefe.cookie)).body

test('anota a alguien sin cuenta y no pisa horarios ocupados', async () => {
  const { status, body } = await anotar({ nombre: ' Pepe 100% ', telefono: '11 5555-0001' })
  assert.equal(status, 201)
  assert.equal(body.cliente, 'Pepe 100%')
  assert.equal(body.clienteId, null)
  assert.equal((await anotar({ nombre: 'Otro', inicio: `${dia}T10:15` })).status, 409)
  assert.equal((await anotar({ nombre: ' ' })).status, 400)
})

test('si el cliente tiene cuenta, ve el turno que le anotaron', async () => {
  const { body } = await anotar({ clienteId: ana.id, inicio: `${dia}T11:00` })
  const mios = (await pedir('GET', '/turnos/mios', ana.cookie)).body
  assert.equal(mios[0].id, body.id)
})

test('busca por nombre sin tildes, teléfono o número de ticket', async () => {
  const pepe = (await buscar('vista=proximos&texto=5555-0001')).turnos[0]
  assert.equal(pepe.cliente, 'Pepe 100%')
  assert.equal((await buscar('vista=proximos&texto=ana')).turnos.length, 1)
  assert.equal((await buscar(`vista=proximos&texto=${encodeURIComponent(`#000${pepe.id}`)}`)).turnos[0].id, pepe.id)
  assert.equal((await buscar('vista=proximos&texto=%25')).turnos.length, 1, '% se busca tal cual, no como comodín')
})

test('mueve un turno a otro barbero', async () => {
  const pepe = (await buscar('vista=proximos&texto=pepe')).turnos[0]
  const { body } = await pedir('PATCH', `/panel/turnos/${pepe.id}/mover`, jefe.cookie, { barberoId: 2, inicio: `${dia}T10:30` })
  assert.equal(body.barberoId, 2)
  assert.equal(body.fin, `${dia}T11:00`)
})

test('cerrar un turno lo suma a los ingresos; uno cancelado no revive', async () => {
  const pasado = await insertarTurno(ana.id, fechas.sumarMinutos(fechas.ahora(), -60))
  const cambiar = (id: number, estado: string) => pedir('PATCH', `/panel/turnos/${id}/estado`, jefe.cookie, { estado })
  assert.equal((await buscar('vista=sinCerrar')).conteos.sinCerrar, 1)
  assert.equal((await cambiar(pasado, 'completado')).status, 200)

  const clientes = (await pedir('GET', '/panel/clientes', jefe.cookie)).body
  assert.equal(clientes[0].gastado, 8000)

  const futuro = (await buscar('vista=proximos&texto=pepe')).turnos[0].id
  assert.equal((await cambiar(futuro, 'completado')).status, 409, 'todavía no empezó')
  assert.equal((await cambiar(futuro, 'cancelado')).status, 200)
  assert.equal((await cambiar(futuro, 'confirmado')).status, 409)
})

test('un servicio desactivado deja de verse y de reservarse', async () => {
  const datos = { nombre: 'Prueba', duracion: 15, precio: 1000, activo: true }
  const { body } = await pedir('POST', '/panel/servicios', jefe.cookie, datos)
  assert.equal((await pedir('PUT', `/panel/servicios/${body.id}`, jefe.cookie, { ...datos, activo: false })).status, 200)
  const publico = (await pedir('GET', '/catalogo')).body.servicios as { id: number }[]
  assert.ok(!publico.some((s) => s.id === body.id))
  assert.equal((await anotar({ nombre: 'Zoe', servicioId: body.id, inicio: `${dia}T16:00` })).status, 404)
})
