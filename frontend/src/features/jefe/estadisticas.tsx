import { useState } from 'react'
import { fechaCorta, formatoFecha } from '../../compartido/fechas'
import { plural, precio } from '../../compartido/formato'
import { useDatos } from '../../compartido/hooks'
import Cargando from '../dashboard/cargando'
import { Dato, Encabezado, Problema } from '../dashboard/piezas'
import { Columnas, Ranking } from './graficos'

interface Grupo { nombre: string; turnos: number; cobrado: number }

interface Resumen {
  desde: string
  hasta: string
  cobrado: number
  cobradoAnterior: number
  porCobrar: number
  atendidos: number
  pendientes: number
  ausentes: number
  cancelados: number
  porDia: { fecha: string; cobrado: number; turnos: number }[]
  porHora: { hora: number; turnos: number }[]
  porServicio: Grupo[]
  porBarbero: Grupo[]
}

const PERIODOS = [
  { valor: 'dia', texto: 'Hoy', anterior: 'todo el día de ayer' },
  { valor: 'semana', texto: 'Semana', anterior: 'toda la semana pasada' },
  { valor: 'mes', texto: 'Mes', anterior: 'todo el mes pasado' },
]

function comparar(actual: number, anterior: number, nombre: string): string {
  if (anterior === 0) return `Sin ingresos en ${nombre}`
  const cambio = Math.round(((actual - anterior) / anterior) * 100)
  if (cambio === 0) return `Igual que ${nombre}`
  return `${cambio > 0 ? '▲' : '▼'} ${Math.abs(cambio)}% contra ${nombre}`
}

const enRanking = (grupos: Grupo[]) =>
  grupos.map((g) => ({
    nombre: g.nombre,
    valor: g.turnos,
    texto: `${plural(g.turnos, 'turno', 'turnos')} · ${precio(g.cobrado)}`,
  }))

function Estadisticas() {
  const [periodo, setPeriodo] = useState(PERIODOS[1])
  const { datos: r, error, recargar } = useDatos<Resumen>(`/panel/estadisticas?periodo=${periodo.valor}`)

  const cerrados = r ? r.atendidos + r.ausentes : 0

  return (
    <>
      <Encabezado etiqueta={r ? (r.desde === r.hasta ? fechaCorta(r.desde) : `${fechaCorta(r.desde)} al ${fechaCorta(r.hasta)}`) : 'Cargando'} titulo="Ingresos"
        ayuda="Cuenta como cobrado cada turno que marcás como «Vino y pagó».">
        <div className="pestanas" role="group" aria-label="Período">
          {PERIODOS.map((p) => (
            <button key={p.valor} type="button" aria-pressed={p === periodo} onClick={() => setPeriodo(p)}>{p.texto}</button>
          ))}
        </div>
      </Encabezado>

      {error && <Problema mensaje={error} reintentar={recargar} />}
      {!r && !error && <Cargando />}

      {r && (
        <div key={periodo.valor} className="estadisticas">
          <section className="datos">
            <Dato destacado titulo="Cobrado" valor={r.cobrado} formato={precio} detalle={comparar(r.cobrado, r.cobradoAnterior, periodo.anterior)} />
            <Dato titulo="Por cobrar" valor={r.porCobrar} formato={precio} detalle={plural(r.pendientes, 'turno confirmado', 'turnos confirmados')} />
            <Dato titulo="Ticket promedio" valor={r.atendidos ? Math.round(r.cobrado / r.atendidos) : 0} formato={precio} detalle={plural(r.atendidos, 'cliente atendido', 'clientes atendidos')} />
            <Dato titulo="No vinieron" valor={r.ausentes}
              detalle={cerrados ? `${Math.round((r.ausentes / cerrados) * 100)}% de los turnos cerrados · ${plural(r.cancelados, 'cancelado', 'cancelados')}` : plural(r.cancelados, 'cancelado', 'cancelados')} />
          </section>

          <div className="graficos">
            {periodo.valor !== 'dia' && (
              <Columnas titulo="Cobrado por día" formato={precio} vacio="Todavía no hay turnos cobrados en este período."
                puntos={r.porDia.map((d) => ({
                  clave: d.fecha,
                  eje: periodo.valor === 'mes' ? String(Number(d.fecha.slice(8))) : formatoFecha(d.fecha, { weekday: 'short' }),
                  nombre: fechaCorta(d.fecha),
                  valor: d.cobrado,
                }))} />
            )}
            <Columnas titulo="Horas con más turnos" formato={(n) => plural(n, 'turno', 'turnos')} vacio="Todavía no hay turnos en este período."
              puntos={r.porHora.map((h) => ({ clave: String(h.hora), eje: String(h.hora), nombre: `De ${h.hora} a ${h.hora + 1} h`, valor: h.turnos }))} />
            <Ranking titulo="Servicios más pedidos" filas={enRanking(r.porServicio)} vacio="Todavía no hay turnos en este período." />
            <Ranking titulo="Por barbero" filas={enRanking(r.porBarbero)} vacio="Todavía no hay turnos en este período." />
          </div>
        </div>
      )}
    </>
  )
}

export default Estadisticas
