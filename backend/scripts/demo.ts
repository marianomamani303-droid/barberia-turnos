// Levanta la app con datos inventados en una base APARTE (barberia_turnos_demo).
// Tu base real no se toca. Uso: npm run demo (desde la carpeta principal)
import { randomBytes } from 'node:crypto'

// Va antes de importar lo que lee el .env
process.env.DB_NOMBRE = 'barberia_turnos_demo'
process.env.PUERTO = process.env.PUERTO_DEMO ?? '3001'
process.env.SERVIR_WEB = 'si'
process.env.JWT_SECRETO = randomBytes(48).toString('hex')

const { default: bcrypt } = await import('bcrypt')
const { pool } = await import('../src/config/db.ts')
const { barberia } = await import('../src/config/barberia.ts')
const { diaSemana, hoy, sumarDias, sumarMinutos, ahora } = await import('../src/utils/fechas.ts')
const { listarBarberos, listarServicios } = await import('../src/features/catalogo/catalogo.repository.ts')
const { crearTablas } = await import('./tablas.ts')

const CLAVE = 'demo1234'
const CLIENTES = [
  'Juan Pérez', 'Martín Sosa', 'Lucas Fernández', 'José Díaz', 'Bruno Acosta', 'Tomás Ruiz',
  'Franco Medina', 'Iván Castro', 'Mateo Silva', 'Joaquín Romero', 'Pablo Núñez', 'Santiago Vega',
]

// Siempre los mismos números "al azar", para que la demo se vea igual cada vez
let semilla = 7
const azar = (n: number) => (semilla = (semilla * 16807) % 2147483647) % n

await crearTablas()
// Se rehace en cada arranque para que las fechas queden alrededor de hoy
for (const tabla of ['bloqueos', 'turnos', 'usuarios']) await pool.query(`DELETE FROM ${tabla}`)

const contrasena = await bcrypt.hash(CLAVE, 10)
const crearUsuario = async (nombre: string, email: string, rol: string) => {
  const [r] = await pool.query('INSERT INTO usuarios (nombre, email, contrasena, rol) VALUES (?, ?, ?, ?)', [nombre, email, contrasena, rol])
  return (r as { insertId: number }).insertId
}
await crearUsuario('Rocío (demo)', 'jefe@demo.test', 'admin')
const clientes: number[] = []
for (const [i, nombre] of CLIENTES.entries()) {
  clientes.push(await crearUsuario(nombre, i === 0 ? 'cliente@demo.test' : `cliente${i}@demo.test`, 'cliente'))
}

const [servicios, barberos] = await Promise.all([listarServicios(true), listarBarberos(true)])
const momento = ahora()
const filas: (string | number)[][] = []
for (let dia = -45; dia <= 10; dia++) {
  const fecha = sumarDias(hoy(), dia)
  if (barberia.diasCerrados.includes(diaSemana(fecha))) continue
  const ocupados: { cliente: number; inicio: string; fin: string }[] = []
  for (const barbero of barberos) {
    let inicio = sumarMinutos(`${fecha}T${barberia.apertura}`, azar(5) * 15)
    while (true) {
      const servicio = servicios[azar(servicios.length)]
      const fin = sumarMinutos(inicio, servicio.duracion)
      if (fin > `${fecha}T${barberia.cierre}`) break
      const cliente = clientes[azar(clientes.length)]
      const choca = ocupados.some((o) => o.cliente === cliente && o.inicio < fin && o.fin > inicio)
      if (!choca && azar(10) < (dia > 3 ? 3 : 7)) {
        const suerte = azar(20)
        // Los últimos de hoy quedan sin cerrar, para mostrar "¿Vinieron?"
        const viejo = sumarMinutos(fin, 90) <= momento
        const estado = suerte === 0 ? 'cancelado' : !viejo ? 'confirmado' : suerte === 1 ? 'ausente' : 'completado'
        filas.push([cliente, barbero.id, servicio.id, inicio, fin, servicio.precio, estado])
        if (estado !== 'cancelado') ocupados.push({ cliente, inicio, fin })
      }
      inicio = sumarMinutos(inicio, Math.ceil(servicio.duracion / 15) * 15 + azar(4) * 15)
    }
  }
}
await pool.query('INSERT INTO turnos (cliente_id, barbero_id, servicio_id, inicio, fin, precio, estado) VALUES ?', [filas])

console.log(`
🎬 DEMO con datos inventados (${filas.length} turnos)
   Abrí:    http://localhost:${process.env.PUERTO}
   Jefe:    jefe@demo.test
   Cliente: cliente@demo.test
   Clave de los dos: ${CLAVE}
`)
await import('../src/server.ts')
