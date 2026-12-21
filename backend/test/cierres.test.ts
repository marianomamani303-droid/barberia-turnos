import assert from 'node:assert/strict'
import { test } from 'node:test'
import { preparar } from './preparar.ts'

const { pedir, crearCliente, crearJefe, dia, otroDia, fechas } = await preparar('cierres')
const ana = await crearCliente('ana')
const jefe = await crearJefe()
const bloquear = (datos: object) => pedir('POST', '/panel/bloqueos', jefe.cookie, datos)
const reservar = (inicio: string, barberoId = 1) =>
  pedir('POST', '/turnos', ana.cookie, { barberoId, servicioId: 1, inicio })
const libres = async (fecha: string, barberoId: number): Promise<string[]> =>
  (await pedir('GET', `/turnos/disponibles?fecha=${fecha}&barberoId=${barberoId}&servicioId=1`, ana.cookie)).body

test('un feriado cierra el día para todos, avisa quién quedó adentro y se puede deshacer', async () => {
  const { body: turno } = await reservar(`${dia}T10:00`)
  const { status, body } = await bloquear({ desde: `${dia}T00:00`, hasta: `${otroDia}T00:00`, motivo: 'Navidad' })
  assert.equal(status, 201)
  assert.equal(body.afectados[0].id, turno.id)

  assert.deepEqual(await libres(dia, 1), [])
  assert.deepEqual(await libres(dia, 2), [])
  assert.equal((await reservar(`${dia}T12:00`)).status, 409)
  assert.equal((await pedir('GET', '/turnos/mios', ana.cookie)).body[0].estado, 'confirmado', 'no se cancela solo')

  const catalogo = (await pedir('GET', '/catalogo')).body
  assert.deepEqual(catalogo.reglas.fechasCerradas, [dia])
  assert.ok(!JSON.stringify(catalogo).includes('Navidad'), 'el motivo es privado')

  assert.equal((await pedir('DELETE', `/panel/bloqueos/${body.id}`, jefe.cookie)).status, 204)
  assert.ok((await libres(dia, 1)).length > 0)
})

test('bloquear unas horas afecta solo a ese barbero y respeta los bordes', async () => {
  await bloquear({ desde: `${otroDia}T13:00`, hasta: `${otroDia}T14:00`, barberoId: 2 })
  const suyos = await libres(otroDia, 2)
  assert.ok(suyos.includes(`${otroDia}T12:30`))
  assert.ok(!suyos.includes(`${otroDia}T12:45`))
  assert.ok(suyos.includes(`${otroDia}T14:00`))
  assert.ok((await libres(otroDia, 1)).includes(`${otroDia}T13:00`))
})

test('rechaza rangos sin sentido', async () => {
  const ayer = fechas.sumarDias(fechas.hoy(), -1)
  assert.equal((await bloquear({ desde: `${dia}T14:00`, hasta: `${dia}T13:00` })).status, 400)
  assert.equal((await bloquear({ desde: `${ayer}T00:00`, hasta: `${ayer}T10:00` })).status, 400)
  assert.equal((await bloquear({ desde: `${dia}T00:00`, hasta: `${fechas.sumarDias(dia, 400)}T00:00` })).status, 400)
})

test('si alguien reserva justo mientras se bloquea, el turno falla o aparece en el aviso', async () => {
  for (const hora of ['09', '11', '13', '15', '17']) {
    const [reserva, cierre] = await Promise.all([
      reservar(`${otroDia}T${hora}:00`, 3),
      bloquear({ desde: `${otroDia}T${hora}:00`, hasta: `${otroDia}T${hora}:30`, barberoId: 3 }),
    ])
    assert.equal(cierre.body.afectados.length, reserva.status === 201 ? 1 : 0)
  }
})
