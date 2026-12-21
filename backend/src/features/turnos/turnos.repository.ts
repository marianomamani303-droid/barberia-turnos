import type { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise'
import { pool } from '../../config/db.ts'
import { sumarDias } from '../../utils/fechas.ts'

export type Estado = 'confirmado' | 'completado' | 'ausente' | 'cancelado'

export interface Turno {
  id: number
  inicio: string // "2026-12-21T18:30"
  fin: string
  precio: number
  estado: Estado
  clienteId: number | null // null: lo anotó el jefe y no tiene cuenta
  cliente: string
  telefono: string | null
  email: string | null
  barberoId: number
  barbero: string
  servicioId: number
  servicio: string
}

type Conexion = Pick<PoolConnection, 'execute'>

const CAMPOS_TURNO = `
  SELECT t.id, t.precio, t.estado,
         DATE_FORMAT(t.inicio, '%Y-%m-%dT%H:%i') AS inicio,
         DATE_FORMAT(t.fin, '%Y-%m-%dT%H:%i') AS fin,
         t.cliente_id AS clienteId, COALESCE(u.nombre, t.cliente_nombre) AS cliente,
         t.cliente_telefono AS telefono, u.email,
         t.barbero_id AS barberoId, b.nombre AS barbero,
         t.servicio_id AS servicioId, s.nombre AS servicio`

const FROM_TURNO = `
    FROM turnos t
    LEFT JOIN usuarios u ON u.id = t.cliente_id
    JOIN barberos b ON b.id = t.barbero_id
    JOIN servicios s ON s.id = t.servicio_id`

const SELECT_TURNO = CAMPOS_TURNO + FROM_TURNO

export async function buscar(id: number, conexion: Conexion = pool): Promise<Turno | null> {
  const [filas] = await conexion.execute<(Turno & RowDataPacket)[]>(`${SELECT_TURNO} WHERE t.id = ?`, [id])
  return filas[0] ?? null
}

export async function listarPorCliente(clienteId: number): Promise<Turno[]> {
  const [filas] = await pool.execute<(Turno & RowDataPacket)[]>(
    `${SELECT_TURNO} WHERE t.cliente_id = ? ORDER BY t.inicio DESC`,
    [clienteId],
  )
  return filas
}

// desde incluido, hasta excluido
export async function listarEntre(desde: string, hasta: string): Promise<Turno[]> {
  const [filas] = await pool.execute<(Turno & RowDataPacket)[]>(
    `${SELECT_TURNO} WHERE t.inicio >= ? AND t.inicio < ? ORDER BY t.inicio, t.id`,
    [desde, hasta],
  )
  return filas
}

// Confirmados que se pisan con [desde, hasta), de un barbero o de todos
export async function listarConfirmadosEntre(
  desde: string,
  hasta: string,
  barberoId: number | null,
): Promise<Turno[]> {
  const [filas] = await pool.execute<(Turno & RowDataPacket)[]>(
    `${SELECT_TURNO} WHERE t.estado = 'confirmado' AND t.inicio < ? AND t.fin > ?
      ${barberoId ? 'AND t.barbero_id = ?' : ''} ORDER BY t.inicio, t.id`,
    barberoId ? [hasta, desde, barberoId] : [hasta, desde],
  )
  return filas
}

// ---------- Buscador del jefe ----------
export const VISTAS = ['proximos', 'sinCerrar', 'completado', 'ausente', 'cancelado'] as const
export type Vista = (typeof VISTAS)[number]

export interface Busqueda {
  vista: Vista
  texto: string      // nombre, email, teléfono o número de turno
  barberoId?: number
  fecha?: string
  pagina: number     // empieza en 0
}

export const POR_PAGINA = 30

const CONDICION_VISTA: Record<Vista, string> = {
  proximos: "t.estado = 'confirmado' AND t.fin > :ahora",
  sinCerrar: "t.estado = 'confirmado' AND t.fin <= :ahora",
  completado: "t.estado = 'completado'",
  ausente: "t.estado = 'ausente'",
  cancelado: "t.estado = 'cancelado'",
}

export async function buscarTurnos(b: Busqueda, ahora: string) {
  const filtros = ['TRUE']
  const valores: Record<string, string | number> = { ahora }
  if (b.barberoId) {
    filtros.push('t.barbero_id = :barberoId')
    valores.barberoId = b.barberoId
  }
  if (b.fecha) {
    filtros.push('t.inicio >= :desde AND t.inicio < :hasta')
    valores.desde = b.fecha
    valores.hasta = sumarDias(b.fecha, 1)
  }
  if (b.texto) {
    // % y _ son comodines de LIKE: se escapan para buscarlos tal cual
    valores.parecido = `%${b.texto.replace(/[\\%_]/g, '\\$&')}%`
    const campos = ['u.nombre', 't.cliente_nombre', 'u.email', 't.cliente_telefono'].map((c) => `${c} LIKE :parecido`)
    const numero = /^\D{0,3}(\d{1,9})$/.exec(b.texto)?.[1] // "42", "#0042" o "N° 42"
    if (numero) {
      campos.push('t.id = :numero')
      valores.numero = Number(numero)
    }
    filtros.push(`(${campos.join(' OR ')})`)
  }
  const donde = filtros.join(' AND ')
  const orden = b.vista === 'proximos' || b.vista === 'sinCerrar' ? 'ASC' : 'DESC'

  const [[lista], [conteos]] = await Promise.all([
    pool.query<(Turno & RowDataPacket)[]>(
      {
        sql: `${SELECT_TURNO} WHERE ${donde} AND ${CONDICION_VISTA[b.vista]}
              ORDER BY t.inicio ${orden}, t.id ${orden}
              LIMIT ${POR_PAGINA} OFFSET ${b.pagina * POR_PAGINA}`,
        namedPlaceholders: true,
      },
      valores,
    ),
    pool.query<(Record<Vista, number> & RowDataPacket)[]>(
      {
        sql: `SELECT ${VISTAS.map((v) => `COUNT(CASE WHEN ${CONDICION_VISTA[v]} THEN 1 END) AS ${v}`).join(', ')}
              ${FROM_TURNO} WHERE ${donde}`,
        namedPlaceholders: true,
      },
      valores,
    ),
  ])
  return { turnos: lista, conteos: conteos[0] }
}

// Turnos ya pasados que el jefe todavía no marcó como atendidos o ausentes
export async function listarSinCerrar(ahora: string): Promise<Turno[]> {
  const [filas] = await pool.execute<(Turno & RowDataPacket)[]>(
    `${SELECT_TURNO} WHERE t.estado = 'confirmado' AND t.fin <= ? ORDER BY t.inicio`,
    [ahora],
  )
  return filas
}

// Horarios ocupados que se pisan con [desde, hasta). Un turno cancelado libera el lugar.
export async function ocupados(
  quien: 'barbero' | 'cliente',
  id: number,
  desde: string,
  hasta: string,
  excluirTurno = 0,
  conexion: Conexion = pool,
): Promise<{ inicio: string; fin: string }[]> {
  const columna = quien === 'barbero' ? 'barbero_id' : 'cliente_id'
  const [filas] = await conexion.execute<({ inicio: string; fin: string } & RowDataPacket)[]>(
    `SELECT DATE_FORMAT(inicio, '%Y-%m-%dT%H:%i') AS inicio, DATE_FORMAT(fin, '%Y-%m-%dT%H:%i') AS fin
       FROM turnos
      WHERE ${columna} = ? AND estado <> 'cancelado' AND inicio < ? AND fin > ? AND id <> ?`,
    [id, hasta, desde, excluirTurno],
  )
  return filas
}

// Reserva la agenda del barbero y del cliente hasta que termine la transacción:
// dos personas no pueden tomar el mismo horario aunque toquen a la vez.
export async function enTransaccion<T>(
  barberoId: number,
  clienteId: number | null,
  tarea: (conexion: PoolConnection) => Promise<T>,
): Promise<T> {
  const conexion = await pool.getConnection()
  try {
    // READ COMMITTED: después de esperar el candado se ve lo que guardó el otro
    await conexion.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED')
    await conexion.beginTransaction()
    await conexion.execute('SELECT id FROM barberos WHERE id = ? FOR UPDATE', [barberoId])
    if (clienteId) await conexion.execute('SELECT id FROM usuarios WHERE id = ? FOR UPDATE', [clienteId])
    const resultado = await tarea(conexion)
    await conexion.commit()
    return resultado
  } catch (error) {
    await conexion.rollback()
    throw error
  } finally {
    conexion.release()
  }
}

export async function crear(
  conexion: Conexion,
  t: Pick<Turno, 'clienteId' | 'barberoId' | 'servicioId' | 'inicio' | 'fin' | 'precio'> & {
    nombre?: string // solo si no tiene cuenta
    telefono?: string
  },
): Promise<number> {
  const [r] = await conexion.execute<ResultSetHeader>(
    `INSERT INTO turnos (cliente_id, cliente_nombre, cliente_telefono, barbero_id, servicio_id, inicio, fin, precio)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [t.clienteId, t.nombre || null, t.telefono || null, t.barberoId, t.servicioId, t.inicio, t.fin, t.precio],
  )
  return r.insertId
}

export async function mover(
  conexion: Conexion,
  id: number,
  t: { barberoId: number; inicio: string; fin: string },
): Promise<boolean> {
  const [r] = await conexion.execute<ResultSetHeader>(
    "UPDATE turnos SET barbero_id = ?, inicio = ?, fin = ? WHERE id = ? AND estado = 'confirmado'",
    [t.barberoId, t.inicio, t.fin, id],
  )
  return r.affectedRows > 0
}

// Cambia el estado solo si nadie lo cambió en el medio
export async function cambiarEstado(id: number, anterior: Estado, nuevo: Estado): Promise<boolean> {
  const [r] = await pool.execute<ResultSetHeader>(
    'UPDATE turnos SET estado = ? WHERE id = ? AND estado = ?',
    [nuevo, id, anterior],
  )
  return r.affectedRows > 0
}
