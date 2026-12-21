import assert from 'node:assert/strict'
import { test } from 'node:test'
import { preparar } from './preparar.ts'

const { pedir, crearCliente, insertarTurno, dia, otroDia, fechas } = await preparar('turnos')
const ana = await crearCliente('ana')
const beto = await crearCliente('beto')

// Servicio 4: corte + barba, 45 minutos
const reservar = (cookie: string, inicio: string, barberoId = 1) =>
  pedir('POST', '/turnos', cookie, { barberoId, servicioId: 4, inicio })
const libres = async (fecha: string, barberoId = 1): Promise<string[]> =>
  (await pedir('GET', `/turnos/disponibles?fecha=${fecha}&barberoId=${barberoId}&servicioId=4`, ana.cookie)).body

test('ofrece horarios desde la apertura hasta el último que entra antes del cierre', async () => {
  const horarios = await libres(dia, 3)
  assert.equal(horarios[0], `${dia}T09:00`)
  assert.equal(horarios.at(-1), `${dia}T19:15`)
})

test('no ofrece días cerrados, lejanos ni inexistentes', async () => {
  let domingo = fechas.hoy()
  while (fechas.diaSemana(domingo) !== 0) domingo = fechas.sumarDias(domingo, 1)
  assert.deepEqual(await libres(domingo), [])
  assert.deepEqual(await libres(fechas.sumarDias(fechas.hoy(), 60)), [])
  assert.equal((await pedir('GET', '/turnos/disponibles?fecha=2027-02-31&barberoId=1&servicioId=4', ana.cookie)).status, 400)
})

test('dos personas que tocan el mismo horario a la vez: solo una lo consigue', async () => {
  for (const hora of ['09', '11', '13', '15', '17']) {
    const respuestas = await Promise.all([
      reservar(ana.cookie, `${dia}T${hora}:00`),
      reservar(beto.cookie, `${dia}T${hora}:15`), // se pisa con el otro
    ])
    assert.deepEqual(respuestas.map((r) => r.status).sort(), [201, 409])
  }
})

test('nadie puede estar con dos barberos al mismo tiempo', async () => {
  const respuestas = await Promise.all([
    reservar(ana.cookie, `${otroDia}T10:00`, 1),
    reservar(ana.cookie, `${otroDia}T10:15`, 2),
  ])
  assert.deepEqual(respuestas.map((r) => r.status).sort(), [201, 409])
})

test('rechaza horarios pasados o fuera de la grilla', async () => {
  assert.equal((await reservar(ana.cookie, `${fechas.sumarDias(fechas.hoy(), -1)}T10:00`)).status, 400)
  assert.equal((await reservar(ana.cookie, `${otroDia}T09:07`)).status, 400)
})

test('se puede reprogramar y cancelar, pero solo el turno propio', async () => {
  const { body: turno } = await reservar(beto.cookie, `${otroDia}T15:00`, 3)
  assert.equal(turno.precio, 12000)
  assert.equal((await pedir('PATCH', `/turnos/${turno.id}/cancelar`, ana.cookie)).status, 404)

  // Quince minutos después se pisa consigo mismo: tiene que dejarlo igual
  const movido = await pedir('PATCH', `/turnos/${turno.id}/reprogramar`, beto.cookie, { inicio: `${otroDia}T15:15` })
  assert.equal(movido.body.fin, `${otroDia}T16:00`)

  assert.equal((await pedir('PATCH', `/turnos/${turno.id}/cancelar`, beto.cookie)).body.estado, 'cancelado')
  assert.equal((await pedir('PATCH', `/turnos/${turno.id}/cancelar`, beto.cookie)).status, 409)
  assert.ok((await libres(otroDia, 3)).includes(`${otroDia}T15:15`), 'el horario cancelado vuelve a estar libre')
})

test('a menos de 2 horas el cliente ya no puede cancelar', async () => {
  const cerca = await insertarTurno(ana.id, fechas.sumarMinutos(fechas.ahora(), 60))
  const lejos = await insertarTurno(ana.id, fechas.sumarMinutos(fechas.ahora(), 130))
  assert.equal((await pedir('PATCH', `/turnos/${cerca}/cancelar`, ana.cookie)).status, 409)
  assert.equal((await pedir('PATCH', `/turnos/${lejos}/cancelar`, ana.cookie)).status, 200)
})
