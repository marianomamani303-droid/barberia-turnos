import { barberia } from '../../config/barberia.ts'
import { diaSemana, hoy, sumarDias } from '../../utils/fechas.ts'
import { listarEntre } from '../turnos/turnos.repository.ts'
import type { Turno } from '../turnos/turnos.repository.ts'

export type Periodo = 'dia' | 'semana' | 'mes'

// Rango [desde, hasta) del período actual y del anterior
function rangos(periodo: Periodo) {
  const fecha = hoy()
  if (periodo === 'dia') {
    return { desde: fecha, hasta: sumarDias(fecha, 1), desdeAnterior: sumarDias(fecha, -1) }
  }
  if (periodo === 'semana') {
    const lunes = sumarDias(fecha, -((diaSemana(fecha) + 6) % 7))
    return { desde: lunes, hasta: sumarDias(lunes, 7), desdeAnterior: sumarDias(lunes, -7) }
  }
  const primero = `${fecha.slice(0, 7)}-01`
  return {
    desde: primero,
    hasta: `${sumarDias(primero, 31).slice(0, 7)}-01`,
    desdeAnterior: `${sumarDias(primero, -1).slice(0, 7)}-01`,
  }
}

const sumar = (lista: Turno[]) => lista.reduce((total, t) => total + t.precio, 0)

function contar(lista: Turno[], clave: (t: Turno) => string) {
  const grupos = new Map<string, { nombre: string; turnos: number; cobrado: number }>()
  for (const t of lista) {
    const nombre = clave(t)
    const grupo = grupos.get(nombre) ?? { nombre, turnos: 0, cobrado: 0 }
    grupo.turnos++
    if (t.estado === 'completado') grupo.cobrado += t.precio
    grupos.set(nombre, grupo)
  }
  return [...grupos.values()].sort((a, b) => b.turnos - a.turnos)
}

export async function estadisticas(periodo: Periodo) {
  const { desde, hasta, desdeAnterior } = rangos(periodo)
  const [lista, anteriores] = await Promise.all([listarEntre(desde, hasta), listarEntre(desdeAnterior, desde)])

  const con = (estado: Turno['estado']) => lista.filter((t) => t.estado === estado)
  const completados = con('completado')
  const vigentes = lista.filter((t) => t.estado !== 'cancelado')

  // Días del período, incluidos los que no tuvieron movimiento
  const porDia: { fecha: string; cobrado: number; turnos: number }[] = []
  for (let fecha = desde; fecha < hasta; fecha = sumarDias(fecha, 1)) {
    const delDia = completados.filter((t) => t.inicio.startsWith(fecha))
    porDia.push({ fecha, cobrado: sumar(delDia), turnos: delDia.length })
  }

  const porHora: { hora: number; turnos: number }[] = []
  const [horaCierre, minutoCierre] = barberia.cierre.split(':').map(Number)
  for (let hora = parseInt(barberia.apertura); hora < horaCierre + (minutoCierre > 0 ? 1 : 0); hora++) {
    porHora.push({ hora, turnos: vigentes.filter((t) => Number(t.inicio.slice(11, 13)) === hora).length })
  }

  return {
    desde,
    hasta: sumarDias(hasta, -1),
    cobrado: sumar(completados),
    cobradoAnterior: sumar(anteriores.filter((t) => t.estado === 'completado')),
    porCobrar: sumar(con('confirmado')),
    atendidos: completados.length,
    pendientes: con('confirmado').length,
    ausentes: con('ausente').length,
    cancelados: con('cancelado').length,
    porDia,
    porHora,
    porServicio: contar(vigentes, (t) => t.servicio),
    porBarbero: contar(vigentes, (t) => t.barbero),
  }
}
