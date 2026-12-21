import { useEffect, useState } from 'react'
import { ahora, diaSemana, formatoFecha, hora, hoy, sumarDias } from '../../compartido/fechas'
import { useDatos } from '../../compartido/hooks'
import type { Reglas } from '../../compartido/tipos'
import { Problema } from './piezas'

interface Props {
  reglas: Reglas
  ruta?: string    // el jefe usa la suya
  consulta: string // "barberoId=1&servicioId=2" o "turnoId=5"
  fechaInicial?: string
  elegido: string
  elegir: (inicio: string) => void
}

function SelectorHorario({ reglas, ruta = '/turnos/disponibles', consulta, fechaInicial, elegido, elegir }: Props) {
  const dias = Array.from({ length: reglas.diasAnticipacion + 1 }, (_, i) => sumarDias(hoy(), i))
  const abierto = (dia: string) => !reglas.diasCerrados.includes(diaSemana(dia)) && !reglas.fechasCerradas.includes(dia)
  // Si hoy ya cerró, arranca en el próximo día abierto
  const conLugar = (dia: string) => abierto(dia) && `${dia}T${reglas.cierre}` > ahora()
  const [fecha, setFecha] = useState(() => elegido.slice(0, 10) || dias.find((d) => d === fechaInicial && abierto(d)) || dias.find(conLugar) || dias[0])
  const { datos: horarios, error, recargar } = useDatos<string[]>(`${ruta}?fecha=${fecha}&${consulta}`)

  // Si el horario elegido dejó de estar libre (cambió el servicio o el barbero), se suelta
  const perdido = !!elegido && !!horarios && !horarios.includes(elegido)
  useEffect(() => {
    if (perdido) elegir('')
  }, [perdido, elegir])

  const grupos = [
    { nombre: 'Mañana', horarios: horarios?.filter((h) => hora(h) < '13:00') },
    { nombre: 'Tarde', horarios: horarios?.filter((h) => hora(h) >= '13:00') },
  ]

  return (
    <div className="horario">
      <div className="horario__dias" role="group" aria-label="Día">
        {dias.map((dia) => (
          <button
            key={dia}
            type="button"
            className="dia"
            aria-pressed={dia === fecha}
            aria-label={formatoFecha(dia, { weekday: 'long', day: 'numeric', month: 'long' })}
            disabled={!abierto(dia)}
            onClick={() => { setFecha(dia); elegir('') }}
          >
            <span>{formatoFecha(dia, { weekday: 'short' })}</span>
            <strong>{Number(dia.slice(8))}</strong>
            <span>{formatoFecha(dia, { month: 'short' })}</span>
          </button>
        ))}
      </div>

      {error && <Problema mensaje={error} reintentar={recargar} />}
      {!horarios && !error && (
        <div className="horario__horas" aria-hidden="true">
          {Array.from({ length: 12 }, (_, i) => <span key={i} className="hora hora--cargando" />)}
        </div>
      )}
      {horarios?.length === 0 && (
        <p className="vacio">No quedan horarios libres ese día. Probá con otro.</p>
      )}
      {grupos.map((grupo) => !!grupo.horarios?.length && (
        <section key={`${fecha}-${grupo.nombre}`}>
          <h4 className="horario__grupo">{grupo.nombre}</h4>
          <div className="horario__horas">
            {grupo.horarios.map((inicio, i) => (
              <button
                key={inicio}
                type="button"
                className="hora"
                style={{ animationDelay: `${Math.min(i, 20) * 14}ms` }}
                aria-pressed={inicio === elegido}
                onClick={() => elegir(inicio)}
              >
                {hora(inicio)}
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

export default SelectorHorario
