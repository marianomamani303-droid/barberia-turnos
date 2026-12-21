import { barberia } from '../../config/barberia.ts'
import { ErrorHttp } from '../../utils/ErrorHttp.ts'
import { ahora, diaSemana, hoy, sumarDias, sumarMinutos } from '../../utils/fechas.ts'
import { buscarPorId } from '../auth/auth.repository.ts'
import { bloqueosEntre } from '../bloqueos/bloqueos.repository.ts'
import { listarBarberos, listarServicios } from '../catalogo/catalogo.repository.ts'
import * as turnos from './turnos.repository.ts'
import type { Estado, Turno } from './turnos.repository.ts'

const HORARIO_TOMADO = 'Ese horario ya no está libre. Elegí otro.'

// ¿La barbería atiende ese día y se puede reservar?
function diaReservable(fecha: string): boolean {
  return (
    fecha >= hoy() &&
    fecha <= sumarDias(hoy(), barberia.diasAnticipacion) &&
    !barberia.diasCerrados.includes(diaSemana(fecha))
  )
}

// Todos los horarios posibles del día para esa duración, sin mirar la agenda.
// El jefe también puede usar el que está corriendo: a las 15:07, el de las 15:00.
function horariosDelDia(fecha: string, duracion: number, esJefe = false): string[] {
  if (!diaReservable(fecha)) return []
  const cierre = `${fecha}T${barberia.cierre}`
  const limite = esJefe ? sumarMinutos(ahora(), -barberia.pasoMinutos) : ahora()
  const horarios: string[] = []
  for (
    let inicio = `${fecha}T${barberia.apertura}`;
    sumarMinutos(inicio, duracion) <= cierre;
    inicio = sumarMinutos(inicio, barberia.pasoMinutos)
  ) {
    if (inicio > limite) horarios.push(inicio)
  }
  return horarios
}

async function buscarServicio(id: number) {
  const servicio = (await listarServicios(true)).find((s) => s.id === id)
  if (!servicio) throw new ErrorHttp(404, 'Ese servicio no está disponible')
  return servicio
}

async function buscarBarbero(id: number) {
  const barbero = (await listarBarberos(true)).find((b) => b.id === id)
  if (!barbero) throw new ErrorHttp(404, 'Ese barbero no está disponible')
  return barbero
}

async function existente(id: number): Promise<Turno> {
  const turno = await turnos.buscar(id)
  if (!turno) throw new ErrorHttp(404, 'No encontramos ese turno')
  return turno
}

async function propio(clienteId: number, id: number): Promise<Turno> {
  const turno = await turnos.buscar(id)
  // 404 también si es de otro: no revela que existe
  if (!turno || turno.clienteId !== clienteId) throw new ErrorHttp(404, 'No encontramos ese turno')
  return turno
}

function exigirModificable(turno: Turno) {
  if (turno.estado !== 'confirmado') throw new ErrorHttp(409, 'Ese turno ya no se puede modificar')
  if (sumarMinutos(ahora(), barberia.horasParaCancelar * 60) > turno.inicio) {
    throw new ErrorHttp(409, `Solo se puede cambiar hasta ${barberia.horasParaCancelar} horas antes`)
  }
}

const duracionDe = (t: Turno) => (Date.parse(`${t.fin}Z`) - Date.parse(`${t.inicio}Z`)) / 60_000

// Horarios libres. Al reprogramar, turnoId hace que el turno no se choque consigo mismo.
export async function disponibles(
  clienteId: number,
  p: { fecha: string; barberoId: number; servicioId: number; turnoId?: number },
): Promise<string[]> {
  let duracion: number
  let barberoId = p.barberoId
  if (p.turnoId) {
    const turno = await propio(clienteId, p.turnoId)
    duracion = duracionDe(turno)
    barberoId = turno.barberoId
  } else {
    duracion = (await buscarServicio(p.servicioId)).duracion
  }
  await buscarBarbero(barberoId)

  return libres(horariosDelDia(p.fecha, duracion), { ...p, barberoId, clienteId, duracion })
}

// Igual que "disponibles", pero para el jefe: puede cambiar de barbero al mover
export async function disponiblesComoJefe(
  p: { fecha: string; barberoId: number; servicioId?: number; turnoId?: number; clienteId?: number },
): Promise<string[]> {
  let duracion: number
  let clienteId: number | null = p.clienteId ?? null
  if (p.turnoId) {
    const turno = await existente(p.turnoId)
    duracion = duracionDe(turno)
    clienteId = turno.clienteId
  } else {
    duracion = (await buscarServicio(p.servicioId ?? 0)).duracion
  }
  await buscarBarbero(p.barberoId)
  return libres(horariosDelDia(p.fecha, duracion, true), { ...p, clienteId, duracion })
}

// Saca los horarios que chocan con la agenda del barbero, la del cliente o un cierre
async function libres(
  horarios: string[],
  p: { fecha: string; barberoId: number; clienteId: number | null; duracion: number; turnoId?: number },
): Promise<string[]> {
  const desde = `${p.fecha}T00:00`
  const hasta = `${sumarDias(p.fecha, 1)}T00:00`
  const ocupados = (
    await Promise.all([
      turnos.ocupados('barbero', p.barberoId, desde, hasta, p.turnoId),
      p.clienteId ? turnos.ocupados('cliente', p.clienteId, desde, hasta, p.turnoId) : [],
      bloqueosEntre(desde, hasta, p.barberoId).then((lista) => lista.map((b) => ({ inicio: b.desde, fin: b.hasta }))),
    ])
  ).flat()

  return horarios.filter((inicio) => {
    const fin = sumarMinutos(inicio, p.duracion)
    return !ocupados.some((o) => o.inicio < fin && o.fin > inicio)
  })
}

async function exigirLibre(
  conexion: Parameters<typeof turnos.crear>[0],
  t: { barberoId: number; clienteId: number | null; inicio: string; fin: string; id?: number },
) {
  if ((await turnos.ocupados('barbero', t.barberoId, t.inicio, t.fin, t.id, conexion)).length > 0) {
    throw new ErrorHttp(409, HORARIO_TOMADO)
  }
  if ((await bloqueosEntre(t.inicio, t.fin, t.barberoId, conexion)).length > 0) {
    throw new ErrorHttp(409, HORARIO_TOMADO)
  }
  if (t.clienteId && (await turnos.ocupados('cliente', t.clienteId, t.inicio, t.fin, t.id, conexion)).length > 0) {
    throw new ErrorHttp(409, 'Ya hay otro turno a ese nombre en ese horario')
  }
}

interface Reserva {
  barberoId: number
  servicioId: number
  inicio: string
}

export const reservar = (clienteId: number, p: Reserva): Promise<Turno> => guardarNuevo({ ...p, clienteId })

// El jefe anota a un cliente con cuenta (clienteId) o a cualquiera por su nombre
export async function anotarComoJefe(
  p: Reserva & ({ clienteId: number } | { clienteId: null; nombre: string; telefono: string }),
): Promise<Turno> {
  if (p.clienteId && (await buscarPorId(p.clienteId))?.rol !== 'cliente') {
    throw new ErrorHttp(404, 'No encontramos a ese cliente')
  }
  return guardarNuevo(p, true)
}

async function guardarNuevo(
  p: Reserva & { clienteId: number | null; nombre?: string; telefono?: string },
  esJefe = false,
): Promise<Turno> {
  const [servicio] = await Promise.all([buscarServicio(p.servicioId), buscarBarbero(p.barberoId)])
  if (!horariosDelDia(p.inicio.slice(0, 10), servicio.duracion, esJefe).includes(p.inicio)) {
    throw new ErrorHttp(400, 'Ese horario no se puede reservar')
  }
  const nuevo = { ...p, fin: sumarMinutos(p.inicio, servicio.duracion), precio: servicio.precio }

  const id = await turnos.enTransaccion(p.barberoId, p.clienteId, async (conexion) => {
    await exigirLibre(conexion, nuevo)
    return turnos.crear(conexion, nuevo)
  })
  return existente(id)
}

export async function reprogramar(clienteId: number, id: number, inicio: string): Promise<Turno> {
  const turno = await propio(clienteId, id)
  exigirModificable(turno)
  return mover(turno, turno.barberoId, inicio)
}

// El jefe puede mover sin límite de horas y pasarlo a otro barbero
export async function moverComoJefe(id: number, barberoId: number, inicio: string): Promise<Turno> {
  return mover(await existente(id), barberoId, inicio, true)
}

async function mover(turno: Turno, barberoId: number, inicio: string, esJefe = false): Promise<Turno> {
  await buscarBarbero(barberoId)
  const duracion = duracionDe(turno)
  if (!horariosDelDia(inicio.slice(0, 10), duracion, esJefe).includes(inicio)) {
    throw new ErrorHttp(400, 'Ese horario no se puede reservar')
  }
  const destino = { barberoId, inicio, fin: sumarMinutos(inicio, duracion) }

  await turnos.enTransaccion(barberoId, turno.clienteId, async (conexion) => {
    await exigirLibre(conexion, { ...turno, ...destino })
    if (!(await turnos.mover(conexion, turno.id, destino))) {
      throw new ErrorHttp(409, 'Ese turno ya no se puede modificar')
    }
  })
  return existente(turno.id)
}

export async function cancelar(clienteId: number, id: number): Promise<Turno> {
  const turno = await propio(clienteId, id)
  exigirModificable(turno)
  return aplicarEstado(turno, 'cancelado')
}

// El jefe no tiene límite de horas. Un turno cancelado no se revive:
// el horario puede estar tomado por otra persona.
export async function cambiarEstadoComoJefe(id: number, nuevo: Estado): Promise<Turno> {
  const turno = await existente(id)
  if (turno.estado === nuevo) return turno
  if (turno.estado === 'cancelado') throw new ErrorHttp(409, 'Ese turno ya estaba cancelado')
  if ((nuevo === 'completado' || nuevo === 'ausente') && turno.inicio > ahora()) {
    throw new ErrorHttp(409, 'Ese turno todavía no empezó')
  }
  return aplicarEstado(turno, nuevo)
}

async function aplicarEstado(turno: Turno, nuevo: Estado): Promise<Turno> {
  if (!(await turnos.cambiarEstado(turno.id, turno.estado, nuevo))) {
    throw new ErrorHttp(409, 'El turno cambió recién. Actualizá la página.')
  }
  return { ...turno, estado: nuevo }
}
