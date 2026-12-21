import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import { Link } from 'react-router'
import { diaSemana, faltan, fechaCorta, hora, hoy, minutosEntre, nombreDia, sumarDias } from '../../compartido/fechas'
import { plural, precio } from '../../compartido/formato'
import { useAhora, useDatos } from '../../compartido/hooks'
import type { Barbero, Bloqueo, Catalogo, Reglas, Turno } from '../../compartido/tipos'
import Cargando from '../dashboard/cargando'
import { Dato, Encabezado, Problema } from '../dashboard/piezas'
import DetalleTurno from './detalleturno'
import NuevoTurno from './nuevoturno'
import VinoONoVino from './vinoonovino'

const ACTUALIZAR_CADA = 30_000
const SIN_CERRAR_VISIBLES = 3

type Previo = { barberoId?: number; inicio?: string; fecha?: string }

function Agenda() {
  const momento = useAhora()
  const [fecha, setFecha] = useState(hoy)
  const [abiertoId, setAbiertoId] = useState<number | null>(null)
  const [anotando, setAnotando] = useState<Previo | null>(null)
  const agenda = useDatos<{ turnos: Turno[]; sinCerrar: Turno[]; bloqueos: Bloqueo[] }>(`/panel/turnos?fecha=${fecha}`)
  const catalogo = useDatos<Catalogo>('/catalogo')
  const { recargar } = agenda

  // Las reservas nuevas aparecen solas
  useEffect(() => {
    const reloj = setInterval(() => void recargar(), ACTUALIZAR_CADA)
    return () => clearInterval(reloj)
  }, [recargar])

  const error = (!agenda.datos && agenda.error) || (!catalogo.datos && catalogo.error)
  const esHoy = fecha === momento.slice(0, 10)
  const turnos = agenda.datos?.turnos ?? []
  const sinCerrar = agenda.datos?.sinCerrar ?? []
  const bloqueos = agenda.datos?.bloqueos ?? []
  const vigentes = turnos.filter((t) => t.estado !== 'cancelado')
  const abierto = turnos.find((t) => t.id === abiertoId)
  const reglas = catalogo.datos?.reglas
  const abreEseDia = !!reglas && !reglas.diasCerrados.includes(diaSemana(fecha))
  const reservable = abreEseDia && !!reglas && !reglas.fechasCerradas.includes(fecha) && `${fecha}T${reglas.cierre}` > momento && fecha <= sumarDias(hoy(), reglas.diasAnticipacion)
  const trabajando = esHoy && abreEseDia && !!reglas && hora(momento) >= reglas.apertura && hora(momento) < reglas.cierre

  // Los barberos activos, más los desactivados que todavía tengan turnos ese día
  const columnas = new Map((catalogo.datos?.barberos ?? []).map((b) => [b.id, b.nombre]))
  for (const t of vigentes) columnas.set(t.barberoId, t.barbero)

  return (
    <>
      <Encabezado etiqueta={nombreDia(fecha)} titulo={fechaCorta(fecha)}
        ayuda={reservable ? 'Tocá un hueco libre para anotar a alguien, o un turno para verlo.' : 'Tocá un turno para verlo.'}>
        <div className="navegador">
          <button type="button" onClick={() => setFecha(sumarDias(fecha, -1))} aria-label="Día anterior">←</button>
          <button type="button" disabled={esHoy} onClick={() => setFecha(hoy())}>Hoy</button>
          <button type="button" onClick={() => setFecha(sumarDias(fecha, 1))} aria-label="Día siguiente">→</button>
          <input type="date" value={fecha} aria-label="Ir a una fecha" onChange={(e) => e.target.value && setFecha(e.target.value)} />
        </div>
        <button type="button" className="boton" disabled={!catalogo.datos} onClick={() => setAnotando({ fecha })}>+ Anotar turno</button>
        <Link to={`/panel/cierres?fecha=${fecha}`} className="boton boton--secundario">Bloquear horario</Link>
      </Encabezado>

      {error && <Problema mensaje={error} reintentar={() => { void recargar(); void catalogo.recargar() }} />}
      {!error && (!agenda.datos || !catalogo.datos) && <Cargando />}

      {agenda.datos && catalogo.datos && (
        <>
          {sinCerrar.length > 0 && (
            <section className="pendientes">
              <h3>¿Vinieron?</h3>
              <p>{plural(sinCerrar.length, 'turno ya terminó y falta', 'turnos ya terminaron y falta')} decir si vinieron, para sumarlos a los ingresos.</p>
              <ul className="lista" role="list">
                {sinCerrar.slice(0, SIN_CERRAR_VISIBLES).map((t) => (
                  <li key={t.id} className="fila">
                    <time className="fila__hora" dateTime={t.inicio}>{hora(t.inicio)}</time>
                    <span className="fila__texto">
                      <strong>{t.cliente}</strong>
                      <small>{nombreDia(t.inicio.slice(0, 10))} · {t.servicio} con {t.barbero} · {precio(t.precio)}</small>
                    </span>
                    <VinoONoVino turno={t} alCambiar={recargar} />
                  </li>
                ))}
              </ul>
              {sinCerrar.length > SIN_CERRAR_VISIBLES && <Link to="/panel/turnos?vista=sinCerrar">Ver los {sinCerrar.length}</Link>}
            </section>
          )}

          {trabajando && <EnEsteMomento barberos={catalogo.datos.barberos} turnos={vigentes} bloqueos={bloqueos} momento={momento} recargar={recargar} anotar={setAnotando} />}

          {!abreEseDia && vigentes.length === 0 ? (
            <p className="vacio">Ese día la barbería está cerrada.</p>
          ) : (
            <Grilla key={fecha} fecha={fecha} momento={momento} columnas={[...columnas]} turnos={vigentes}
              bloqueos={bloqueos} reglas={catalogo.datos.reglas} abrir={setAbiertoId} anotar={reservable ? setAnotando : undefined} />
          )}

          <section className="datos">
            <Dato titulo="Turnos del día" valor={vigentes.length}
              detalle={plural(turnos.length - vigentes.length, 'cancelado', 'cancelados')} />
            <Dato titulo="Cobrado" formato={precio}
              valor={turnos.filter((t) => t.estado === 'completado').reduce((s, t) => s + t.precio, 0)} />
            <Dato titulo="Por cobrar" formato={precio}
              valor={turnos.filter((t) => t.estado === 'confirmado').reduce((s, t) => s + t.precio, 0)} />
          </section>

          {abierto && <DetalleTurno key={abierto.id} turno={abierto} catalogo={catalogo.datos} cerrar={() => setAbiertoId(null)} alCambiar={recargar} />}
          {anotando && <NuevoTurno catalogo={catalogo.datos} previo={anotando} cerrar={() => setAnotando(null)} alGuardar={recargar} />}
        </>
      )}
    </>
  )
}

// Una tarjeta por barbero: qué hace ahora y qué sigue
function EnEsteMomento({ barberos, turnos, bloqueos, momento, recargar, anotar }: {
  barberos: Barbero[]
  turnos: Turno[]
  bloqueos: Bloqueo[]
  momento: string
  recargar: () => void
  anotar: (previo: Previo) => void
}) {
  return (
    <section className="ahora" aria-label="En este momento">
      {barberos.map((b) => {
        const suyos = turnos.filter((t) => t.barberoId === b.id && t.estado === 'confirmado')
        const actual = suyos.find((t) => t.inicio <= momento && t.fin > momento)
        const cierre = bloqueos.find((q) => (q.barberoId ?? b.id) === b.id && q.desde <= momento && q.hasta > momento)
        const sigue = suyos.find((t) => t.inicio > momento)
        return (
          <article key={b.id} className="ahora__tarjeta" data-ocupado={!!actual || undefined}>
            <span className="ahora__barbero">{b.nombre}</span>
            <h3>{actual ? actual.cliente : cierre ? 'No atiende' : 'Libre'}</h3>
            <p>{actual ? `${actual.servicio}, hasta las ${hora(actual.fin)}` : cierre ? cierre.motivo || 'Horario bloqueado' : sigue ? `Hasta las ${hora(sigue.inicio)}` : 'No tiene más turnos hoy'}</p>
            {actual && <VinoONoVino turno={actual} alCambiar={recargar} />}
            {!actual && !cierre && (
              <button type="button" className="boton boton--chico boton--secundario" onClick={() => anotar({ barberoId: b.id })}>+ Anotar a alguien</button>
            )}
            {sigue && <small className="suave">Sigue {sigue.cliente}, {faltan(sigue.inicio, momento)}</small>}
          </article>
        )
      })}
    </section>
  )
}

interface GrillaProps {
  fecha: string
  momento: string
  columnas: [number, string][]
  turnos: Turno[]
  bloqueos: Bloqueo[]
  reglas: Reglas
  abrir: (id: number) => void
  anotar?: (previo: Previo) => void // sin esto, los huecos no se pueden tocar
}

const PASO = 15
const comoHora = (minutos: number) =>
  `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`

// Un barbero por columna y las horas hacia abajo (--m son minutos)
function Grilla({ fecha, momento, columnas, turnos, bloqueos, reglas, abrir, anotar }: GrillaProps) {
  const caja = useRef<HTMLDivElement>(null)
  const [hueco, setHueco] = useState<{ barberoId: number; m: number } | null>(null)

  const delDia = (m: string) => minutosEntre(`${fecha}T00:00`, m)
  // Si algún turno quedó fuera del horario (porque lo cambiaste), la grilla se estira
  const desde = Math.floor(Math.min(delDia(`${fecha}T${reglas.apertura}`), ...turnos.map((t) => delDia(t.inicio))) / 60) * 60
  const hasta = Math.ceil(Math.max(delDia(`${fecha}T${reglas.cierre}`), ...turnos.map((t) => delDia(t.fin))) / 60) * 60
  const total = hasta - desde
  const linea = delDia(momento) - desde
  const lineaVisible = linea > 0 && linea < total
  const horas = Array.from({ length: total / 60 }, (_, i) => i * 60)

  // Arranca mostrando lo que importa: la hora actual, o el primer turno del día
  const foco = useRef(lineaVisible ? linea : turnos.length ? delDia(turnos[0].inicio) - desde : 0)
  useEffect(() => {
    const alto = caja.current?.querySelector('.grilla__pista')?.clientHeight ?? 0
    caja.current?.scrollTo({ top: Math.max(0, ((foco.current - 45) / total) * alto) })
  // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al abrir el día
  }, [])

  // En qué cuarto de hora libre está el mouse (o el dedo)
  const huecoEn = (e: MouseEvent<HTMLElement>, barberoId: number) => {
    if (e.target !== e.currentTarget) return null
    const m = Math.floor((e.nativeEvent.offsetY / e.currentTarget.clientHeight) * total / PASO) * PASO
    const inicio = `${fecha}T${comoHora(desde + m)}`
    const dentro = hora(inicio) >= reglas.apertura && hora(inicio) < reglas.cierre
    const pasado = minutosEntre(inicio, momento) >= PASO
    const ocupado = turnos.some((t) => t.barberoId === barberoId && t.inicio <= inicio && t.fin > inicio)
    const cerrado = bloqueos.some((q) => (q.barberoId ?? barberoId) === barberoId && q.desde <= inicio && q.hasta > inicio)
    return dentro && !pasado && !ocupado && !cerrado ? { barberoId, m, inicio } : null
  }

  if (columnas.length === 0) return <p className="vacio">Agregá un barbero en la sección Servicios para ver la agenda.</p>

  return (
    <div>
      <ul className="leyenda" role="list" aria-label="Colores">
        <li className="cita--confirmado">Confirmado</li>
        <li className="cita--completado">Vino y pagó</li>
        <li className="cita--ausente">No vino</li>
      </ul>
      <div ref={caja} className="grilla" tabIndex={0} role="region" aria-label="Agenda por barbero">
        <div className="grilla__interior" style={{ '--columnas': columnas.length, '--total': total } as CSSProperties}>
          <div className="grilla__horas" aria-hidden="true">
            {horas.map((m) => <span key={m} style={{ '--m': m } as CSSProperties}>{comoHora(desde + m)}</span>)}
            {lineaVisible && <strong style={{ '--m': linea } as CSSProperties}>{hora(momento)}</strong>}
          </div>
          {columnas.map(([id, nombre]) => {
            const propios = turnos.filter((t) => t.barberoId === id)
            return (
              <section key={id} className="grilla__columna" aria-label={nombre}>
                <h4>{nombre} <small>{propios.length}</small></h4>
                {/* Con teclado se anota desde el botón "+ Anotar turno" */}
                <div
                  className="grilla__pista"
                  data-tocable={(!!anotar && hueco?.barberoId === id) || undefined}
                  onMouseMove={anotar && ((e) => {
                    const nuevo = huecoEn(e, id)
                    if (nuevo?.m !== hueco?.m || nuevo?.barberoId !== hueco?.barberoId) setHueco(nuevo)
                  })}
                  onMouseLeave={() => setHueco(null)}
                  onClick={anotar && ((e) => {
                    const elegido = huecoEn(e, id)
                    if (elegido) anotar({ barberoId: id, inicio: elegido.inicio, fecha })
                  })}
                >
                  {bloqueos.filter((q) => (q.barberoId ?? id) === id).map((q) => {
                    const m = Math.max(0, delDia(q.desde) - desde)
                    const fin = Math.min(total, delDia(q.hasta) - desde)
                    return fin > m && (
                      <span key={q.id} className="grilla__cierre" style={{ '--m': m, '--d': fin - m } as CSSProperties}>
                        {q.motivo || 'No atiende'}
                      </span>
                    )
                  })}
                  {hueco?.barberoId === id && (
                    <span className="grilla__hueco" style={{ '--m': hueco.m, '--d': PASO } as CSSProperties}>+ Anotar {comoHora(desde + hueco.m)}</span>
                  )}
                  {propios.map((t, i) => {
                    const duracion = minutosEntre(t.inicio, t.fin)
                    return (
                      <button key={t.id} type="button" onClick={() => abrir(t.id)}
                        className={`cita cita--${t.estado} ${duracion < 25 ? 'cita--corta' : ''}`}
                        style={{ '--m': delDia(t.inicio) - desde, '--d': duracion, animationDelay: `${Math.min(i, 12) * 35}ms` } as CSSProperties}
                        title={`${hora(t.inicio)} ${t.cliente} · ${t.servicio}`}>
                        <span className="cita__hora">{hora(t.inicio)}</span>
                        <strong>{t.cliente}</strong>
                        <span className="cita__servicio">{t.servicio}</span>
                      </button>
                    )
                  })}
                </div>
              </section>
            )
          })}
          {lineaVisible && <div className="grilla__ahora" style={{ '--m': linea } as CSSProperties} />}
        </div>
      </div>
    </div>
  )
}

export default Agenda
