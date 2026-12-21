import { barberia } from '../../config/barberia.ts'
import { ErrorHttp } from '../../utils/ErrorHttp.ts'
import { ahora, hoy, sumarDias } from '../../utils/fechas.ts'
import { listarBarberos } from '../catalogo/catalogo.repository.ts'
import { listarConfirmadosEntre } from '../turnos/turnos.repository.ts'
import type { Turno } from '../turnos/turnos.repository.ts'
import * as bloqueos from './bloqueos.repository.ts'
import type { Bloqueo, DatosBloqueo } from './bloqueos.repository.ts'

const MAXIMO_DIAS = 366

export function validarRango(desde: string, hasta: string) {
  if (hasta <= desde) throw new ErrorHttp(400, 'El final tiene que ser después del comienzo')
  if (hasta <= ahora()) throw new ErrorHttp(400, 'Ese momento ya pasó')
  if (hasta > `${sumarDias(desde.slice(0, 10), MAXIMO_DIAS)}T00:00`) {
    throw new ErrorHttp(400, 'Se puede bloquear hasta un año seguido')
  }
}

// Turnos que ya estaban reservados y quedan adentro. No se cancelan solos:
// el jefe decide si los mueve, los cancela o los atiende igual.
export async function afectados(b: Pick<DatosBloqueo, 'desde' | 'hasta' | 'barberoId'>): Promise<Turno[]> {
  const momento = ahora()
  const desde = b.desde > momento ? b.desde : momento
  return listarConfirmadosEntre(desde, b.hasta, b.barberoId)
}

export async function listar(): Promise<(Bloqueo & { afectados: Turno[] })[]> {
  const vigentes = await bloqueos.listarVigentes(ahora())
  return Promise.all(vigentes.map(async (b) => ({ ...b, afectados: await afectados(b) })))
}

export async function bloquear(b: DatosBloqueo): Promise<{ id: number; afectados: Turno[] }> {
  validarRango(b.desde, b.hasta)
  if (b.barberoId && !(await listarBarberos(true)).some((x) => x.id === b.barberoId)) {
    throw new ErrorHttp(404, 'Ese barbero no está disponible')
  }
  const id = await bloqueos.crear(b)
  return { id, afectados: await afectados(b) }
}

// Días de los próximos en que la barbería entera no abre, para apagarlos en el calendario
export async function fechasCerradas(): Promise<string[]> {
  const primero = hoy()
  const ultimo = sumarDias(primero, barberia.diasAnticipacion)
  const generales = (await bloqueos.bloqueosEntre(`${primero}T00:00`, `${sumarDias(ultimo, 1)}T00:00`)).filter(
    (b) => b.barberoId === null,
  )
  const fechas: string[] = []
  for (let f = primero; f <= ultimo; f = sumarDias(f, 1)) {
    if (generales.some((b) => b.desde <= `${f}T${barberia.apertura}` && b.hasta >= `${f}T${barberia.cierre}`)) {
      fechas.push(f)
    }
  }
  return fechas
}
