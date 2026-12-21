import assert from 'node:assert/strict'
import { test } from 'node:test'
import { preparar } from './preparar.ts'

const { pedir, crearCliente, crearJefe } = await preparar('auth')
const ana = await crearCliente('ana')
const jefe = await crearJefe()
const entrar = (email: string, contrasena: string) => pedir('POST', '/auth/login', '', { email, contrasena })

test('el registro deja la sesión iniciada y nunca devuelve la contraseña', async () => {
  const yo = await pedir('GET', '/auth/yo', ana.cookie)
  assert.equal(yo.body.id, ana.id)
  assert.equal(yo.body.rol, 'cliente')
  assert.ok(!JSON.stringify(yo.body).includes('$2b$'))
})

test('no se puede registrar dos veces el mismo email, ni elegir el rol', async () => {
  const datos = { nombre: 'Eva', email: 'eva@prueba.test', contrasena: 'clave-prueba-1', rol: 'admin' }
  assert.equal((await pedir('POST', '/auth/registro', '', datos)).body.rol, 'cliente')
  assert.equal((await pedir('POST', '/auth/registro', '', { ...datos, email: 'EVA@prueba.test' })).status, 409)
})

test('rechaza contraseñas cortas y emails mal escritos', async () => {
  const datos = { nombre: 'Leo', email: 'leo@prueba.test', contrasena: 'clave-prueba-1' }
  assert.equal((await pedir('POST', '/auth/registro', '', { ...datos, contrasena: 'corta' })).status, 400)
  assert.equal((await pedir('POST', '/auth/registro', '', { ...datos, email: 'leo' })).status, 400)
})

test('sin sesión o con un token falso no se ve nada', async () => {
  for (const ruta of ['/turnos/mios', '/panel/clientes', '/panel/bloqueos', '/auth/yo']) {
    assert.equal((await pedir('GET', ruta)).status, 401)
    assert.equal((await pedir('GET', ruta, 'token=abc.def.ghi')).status, 401)
  }
})

test('cada rol entra solo a lo suyo', async () => {
  for (const ruta of ['/panel/clientes', '/panel/catalogo', '/panel/bloqueos', '/panel/estadisticas?periodo=mes']) {
    assert.equal((await pedir('GET', ruta, ana.cookie)).status, 403)
    assert.equal((await pedir('GET', ruta, jefe.cookie)).status, 200)
  }
  assert.equal((await pedir('GET', '/turnos/mios', jefe.cookie)).status, 403)
})

// Va último: deja bloqueados los intentos desde esta dirección
test('el login no revela qué emails existen y frena a quien prueba muchas claves', async () => {
  assert.equal((await entrar('ANA@prueba.test', 'clave-prueba-1')).status, 200)
  const claveMala = await entrar('ana@prueba.test', 'otra-clave')
  const noExiste = await entrar('nadie@prueba.test', 'otra-clave')
  assert.equal(claveMala.status, 401)
  assert.deepEqual(claveMala.body, noExiste.body)

  for (let i = 0; i < 8; i++) assert.equal((await entrar('ana@prueba.test', `clave-${i}`)).status, 401)
  assert.equal((await entrar('ana@prueba.test', 'clave-prueba-1')).status, 429)
})
