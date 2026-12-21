// Cada archivo de pruebas usa su propia base, que se crea al empezar y se borra al terminar.
// Nunca toca la base real: el nombre siempre empieza con "barberia_turnos_test_".
import type { AddressInfo } from 'node:net'
import { after } from 'node:test'

interface Respuesta {
  status: number
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- las pruebas miran cualquier respuesta
  body: any
  cookie: string
}

export async function preparar(nombre: string) {
  process.env.DB_NOMBRE = `barberia_turnos_test_${nombre}`
  process.env.JWT_SECRETO = 'secreto-solo-para-pruebas'
  const { conectar, crearTablas } = await import('../scripts/tablas.ts')
  const { pool } = await import('../src/config/db.ts')
  const { app } = await import('../src/app.ts')
  const fechas = await import('../src/utils/fechas.ts')
  const { barberia } = await import('../src/config/barberia.ts')

  const borrarBase = async () => {
    const conexion = await conectar()
    await conexion.query(`DROP DATABASE IF EXISTS ${process.env.DB_NOMBRE}`)
    await conexion.end()
  }
  await borrarBase()
  await crearTablas()
  const servidor = app.listen(0, '127.0.0.1')
  await new Promise((listo) => servidor.once('listening', listo))
  const base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api`

  after(async () => {
    servidor.close()
    servidor.closeAllConnections()
    await pool.end()
    await borrarBase()
  })

  async function pedir(metodo: string, ruta: string, cookie = '', body?: unknown): Promise<Respuesta> {
    const r = await fetch(base + ruta, {
      method: metodo,
      headers: { 'Content-Type': 'application/json', cookie },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    return { status: r.status, body: await r.json().catch(() => null), cookie: r.headers.get('set-cookie')?.split(';')[0] ?? '' }
  }

  async function crearCliente(nombreCliente: string) {
    const r = await pedir('POST', '/auth/registro', '', {
      nombre: nombreCliente, email: `${nombreCliente}@prueba.test`, contrasena: 'clave-prueba-1',
    })
    return { id: r.body.id as number, cookie: r.cookie }
  }

  async function crearJefe() {
    const jefe = await crearCliente('jefe')
    await pool.query("UPDATE usuarios SET rol = 'admin' WHERE id = ?", [jefe.id])
    return jefe
  }

  // Dos días seguidos en que la barbería abre, lejos del límite para cancelar
  let dia = fechas.sumarDias(fechas.hoy(), 2)
  const abre = (f: string) => !barberia.diasCerrados.includes(fechas.diaSemana(f))
  while (!abre(dia) || !abre(fechas.sumarDias(dia, 1))) dia = fechas.sumarDias(dia, 1)

  // Un turno puesto a mano, para simular los que ya pasaron o están por empezar
  async function insertarTurno(clienteId: number, inicio: string, estado = 'confirmado') {
    const [r] = await pool.query(
      'INSERT INTO turnos (cliente_id, barbero_id, servicio_id, inicio, fin, precio, estado) VALUES (?, 2, 1, ?, ?, 8000, ?)',
      [clienteId, inicio, fechas.sumarMinutos(inicio, 30), estado],
    )
    return (r as { insertId: number }).insertId
  }

  return { pedir, crearCliente, crearJefe, insertarTurno, dia, otroDia: fechas.sumarDias(dia, 1), fechas }
}
