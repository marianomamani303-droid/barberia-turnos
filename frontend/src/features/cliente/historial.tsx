import { useState } from 'react'
import { fechaLarga, hora } from '../../compartido/fechas'
import { precio } from '../../compartido/formato'
import { useDatos } from '../../compartido/hooks'
import type { Estado, Turno } from '../../compartido/tipos'
import Cargando from '../dashboard/cargando'
import { Encabezado, Insignia, Problema } from '../dashboard/piezas'

const FILTROS: { valor: Estado | 'todos'; texto: string }[] = [
  { valor: 'todos', texto: 'Todos' },
  { valor: 'confirmado', texto: 'Confirmados' },
  { valor: 'completado', texto: 'Atendidos' },
  { valor: 'cancelado', texto: 'Cancelados' },
  { valor: 'ausente', texto: 'Ausentes' },
]

function Historial() {
  const { datos: turnos, error, recargar } = useDatos<Turno[]>('/turnos/mios')
  const [filtro, setFiltro] = useState<Estado | 'todos'>('todos')

  if (error) return <Problema mensaje={error} reintentar={recargar} />
  if (!turnos) return <Cargando />
  const visibles = turnos.filter((t) => filtro === 'todos' || t.estado === filtro)

  return (
    <>
      <Encabezado etiqueta="Mi cuenta" titulo="Historial" />
      <div className="pestanas" role="group" aria-label="Filtrar por estado">
        {FILTROS.map((f) => (
          <button key={f.valor} type="button" aria-pressed={f.valor === filtro} onClick={() => setFiltro(f.valor)}>{f.texto}</button>
        ))}
      </div>
      {visibles.length === 0 ? (
        <p className="vacio">No hay turnos para mostrar.</p>
      ) : (
        <ul key={filtro} className="lista" role="list">
          {visibles.map((t) => (
            <li key={t.id} className="fila">
              <time className="fila__hora" dateTime={t.inicio}>{hora(t.inicio)}</time>
              <span className="fila__texto">
                <strong>{t.servicio} con {t.barbero}</strong>
                <small>{fechaLarga(t.inicio)} de {t.inicio.slice(0, 4)}</small>
              </span>
              <Insignia estado={t.estado} />
              <span className="fila__precio">{precio(t.precio)}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

export default Historial
