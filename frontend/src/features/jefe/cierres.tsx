import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { pedir } from '../../compartido/api'
import { diaSemana, esFecha, fechaCorta, fechaLarga, hora, hoy, nombreDia, sumarDias } from '../../compartido/fechas'
import { plural } from '../../compartido/formato'
import { useDatos } from '../../compartido/hooks'
import type { Bloqueo, Catalogo, Turno } from '../../compartido/tipos'
import { avisar } from '../dashboard/avisar'
import Cargando from '../dashboard/cargando'
import { Encabezado, Modal, Problema } from '../dashboard/piezas'
import DetalleTurno, { type ModoDetalle } from './detalleturno'
import { feriadosDe } from './feriados'

type Cierre = Bloqueo & { afectados: Turno[] }

const esMedianoche = (momento: string) => hora(momento) === '00:00'

// "Viernes, 25 de diciembre" · "vie, 1 ene al dom, 10 ene" · "Mañana, de 13:00 a 14:00"
function cuando(desde: string, hasta: string): string {
  const primero = desde.slice(0, 10)
  if (esMedianoche(desde) && esMedianoche(hasta)) {
    const ultimo = sumarDias(hasta.slice(0, 10), -1)
    return primero === ultimo ? `${nombreDia(primero)}, todo el día` : `${fechaCorta(primero)} al ${fechaCorta(ultimo)}`
  }
  return `${nombreDia(primero)}, de ${hora(desde)} a ${hora(hasta)}`
}

const avisoAfectados = (n: number) =>
  `${plural(n, 'turno ya reservado queda adentro', 'turnos ya reservados quedan adentro')}. No se ${n === 1 ? 'cancela solo' : 'cancelan solos'}`

function Cierres() {
  const [parametros] = useSearchParams() // la agenda enlaza a ?fecha=2026-12-25
  const pedida = parametros.get('fecha')
  const fechaInicial = esFecha(pedida) && pedida >= hoy() ? pedida : hoy()
  const [abierto, setAbierto] = useState(parametros.has('fecha'))
  const [detalle, setDetalle] = useState<{ turno: Turno; modo: ModoDetalle } | null>(null)
  const [guardando, setGuardando] = useState(false)
  const { datos: cierres, error, recargar } = useDatos<Cierre[]>('/panel/bloqueos')
  const { datos: catalogo, error: errorCatalogo, recargar: recargarCatalogo } = useDatos<Catalogo>('/catalogo')

  if ((error && !cierres) || (errorCatalogo && !catalogo)) {
    return <Problema mensaje={error || errorCatalogo} reintentar={() => { recargar(); recargarCatalogo() }} />
  }
  if (!cierres || !catalogo) return <Cargando />

  const anio = Number(hoy().slice(0, 4))
  const feriados = [...feriadosDe(anio), ...feriadosDe(anio + 1)]
    .filter((f) => f.fecha >= hoy() && !catalogo.reglas.diasCerrados.includes(diaSemana(f.fecha)))
    .filter((f) => !cierres.some((c) => !c.barberoId && c.desde <= `${f.fecha}T00:00` && c.hasta >= `${sumarDias(f.fecha, 1)}T00:00`))
    .slice(0, 3)

  const cambiar = async (tarea: () => Promise<unknown>, mensaje: string) => {
    setGuardando(true)
    try {
      await tarea()
      avisar(mensaje)
    } catch (e) {
      avisar((e as Error).message, 'error')
    } finally {
      setGuardando(false)
      recargar()
    }
  }

  return (
    <>
      <Encabezado etiqueta="Feriados, vacaciones y horas sueltas" titulo="Cierres" ayuda="Lo que bloquees acá no se puede reservar.">
        <button type="button" className="boton" onClick={() => setAbierto(true)}>+ Bloquear</button>
      </Encabezado>

      {feriados.length > 0 && (
        <section className="bloque">
          <h3>¿Cerrás estos feriados?</h3>
          <div className="ahora">
            {feriados.map((f) => (
              <article key={f.fecha} className="ahora__tarjeta">
                <span className="ahora__barbero">{fechaCorta(f.fecha)}</span>
                <h4>{f.nombre}</h4>
                <button type="button" className="boton boton--chico boton--secundario" disabled={guardando}
                  aria-label={`Cerrar el ${fechaLarga(f.fecha)}, ${f.nombre}`}
                  onClick={() => cambiar(
                    () => pedir('/panel/bloqueos', 'POST', { desde: `${f.fecha}T00:00`, hasta: `${sumarDias(f.fecha, 1)}T00:00`, motivo: f.nombre }),
                    `${f.nombre}: cerrado todo el día`,
                  )}>Cerrar ese día</button>
              </article>
            ))}
          </div>
          <small className="suave">No incluye los feriados que se trasladan ni los puentes: esos agregalos con «Bloquear».</small>
        </section>
      )}

      <section className="bloque">
        <h3>Bloqueado</h3>
        {cierres.length === 0 ? (
          <p className="vacio">No hay nada bloqueado. Se puede reservar en todo el horario de atención.</p>
        ) : (
          <ul className="lista" role="list">
            {cierres.map((c) => (
              <li key={c.id} className="fila">
                <span className="fila__texto">
                  <strong>{cuando(c.desde, c.hasta)}</strong>
                  <small>{[c.barbero ?? 'Toda la barbería', c.motivo].filter(Boolean).join(' · ')}</small>
                </span>
                <button type="button" className="boton boton--chico boton--secundario" disabled={guardando}
                  aria-label={`Desbloquear ${cuando(c.desde, c.hasta)}`}
                  onClick={() => cambiar(() => pedir(`/panel/bloqueos/${c.id}`, 'DELETE'), 'Desbloqueado: ya se puede reservar')}>Desbloquear</button>
                {c.afectados.length > 0 && (
                  <div className="pendientes pendientes--dentro">
                    <p><strong>{avisoAfectados(c.afectados.length)}: movelos o cancelalos.</strong></p>
                    <ul className="lista" role="list">
                      {c.afectados.map((t) => (
                        <li key={t.id} className="fila">
                          <time className="fila__hora" dateTime={t.inicio}>{hora(t.inicio)}</time>
                          <span className="fila__texto"><strong>{t.cliente}</strong><small>{fechaCorta(t.inicio)} · {t.servicio} con {t.barbero}</small></span>
                          <div className="acciones">
                            <button type="button" className="boton boton--chico" aria-label={`Mover el turno de ${t.cliente}`} onClick={() => setDetalle({ turno: t, modo: 'mover' })}>Mover</button>
                            <button type="button" className="enlace-peligro" aria-label={`Cancelar el turno de ${t.cliente}`} onClick={() => setDetalle({ turno: t, modo: 'cancelar' })}>Cancelar</button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {abierto && <NuevoCierre catalogo={catalogo} fechaInicial={fechaInicial} cerrar={() => setAbierto(false)} alGuardar={recargar} />}
      {detalle && (
        <DetalleTurno turno={detalle.turno} modoInicial={detalle.modo} catalogo={catalogo} cerrar={() => setDetalle(null)} alCambiar={recargar} />
      )}
    </>
  )
}

function NuevoCierre({ catalogo, fechaInicial, cerrar, alGuardar }: {
  catalogo: Catalogo
  fechaInicial: string
  cerrar: () => void
  alGuardar: () => void
}) {
  const [diaEntero, setDiaEntero] = useState(true)
  const [barberoId, setBarberoId] = useState(0)
  const [primero, setPrimero] = useState(fechaInicial)
  const [ultimo, setUltimo] = useState(fechaInicial)
  const [de, setDe] = useState('13:00')
  const [a, setA] = useState('14:00')
  const [motivo, setMotivo] = useState('')
  const [guardando, setGuardando] = useState(false)

  const completo = !!primero && (diaEntero ? !!ultimo && ultimo >= primero : !!de && !!a && a > de)
  const desde = diaEntero ? `${primero}T00:00` : `${primero}T${de}`
  const hasta = completo ? (diaEntero ? `${sumarDias(ultimo, 1)}T00:00` : `${primero}T${a}`) : ''

  const guardar = async () => {
    setGuardando(true)
    try {
      await pedir('/panel/bloqueos', 'POST', { barberoId: barberoId || null, desde, hasta, motivo })
      avisar(`Bloqueado: ${cuando(desde, hasta)}`)
      cerrar()
      alGuardar()
    } catch (e) {
      avisar((e as Error).message, 'error')
      setGuardando(false)
    }
  }

  return (
    <Modal titulo="Bloquear" cerrar={cerrar}>
      <div className="pestanas" role="group" aria-label="Qué bloquear">
        <button type="button" aria-pressed={diaEntero} onClick={() => setDiaEntero(true)}>Días enteros</button>
        <button type="button" aria-pressed={!diaEntero} onClick={() => setDiaEntero(false)}>Unas horas</button>
      </div>
      <div className="formulario">
        <label>¿Quién no atiende?
          <select value={barberoId} onChange={(e) => setBarberoId(Number(e.target.value))}>
            <option value={0}>Toda la barbería</option>
            {catalogo.barberos.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
          </select>
        </label>
        {diaEntero ? (
          <div className="formulario__par">
            <label>Desde el
              <input type="date" value={primero} min={hoy()} onChange={(e) => {
                setPrimero(e.target.value)
                if (ultimo < e.target.value) setUltimo(e.target.value)
              }} />
            </label>
            <label>Hasta el
              <input type="date" value={ultimo} min={primero || hoy()} onChange={(e) => setUltimo(e.target.value)} />
            </label>
          </div>
        ) : (
          <>
            <label>¿Qué día?
              <input type="date" value={primero} min={hoy()} onChange={(e) => setPrimero(e.target.value)} />
            </label>
            <div className="formulario__par">
              <label>De <input type="time" value={de} step={900} onChange={(e) => setDe(e.target.value)} /></label>
              <label>A <input type="time" value={a} step={900} onChange={(e) => setA(e.target.value)} /></label>
            </div>
          </>
        )}
        <label>Motivo (opcional)
          <input value={motivo} maxLength={80} placeholder="Vacaciones, médico…" onChange={(e) => setMotivo(e.target.value)} />
          <small className="suave">Solo lo ves vos.</small>
        </label>
      </div>

      {completo && <Afectados desde={desde} hasta={hasta} barberoId={barberoId} />}

      <button type="button" className="boton modal__accion" disabled={!completo || guardando} onClick={guardar}>
        {completo ? `Bloquear: ${cuando(desde, hasta)}` : diaEntero ? 'Revisá las fechas' : 'Revisá el día y las horas'}
      </button>
    </Modal>
  )
}

// Avisa antes de guardar si ya hay gente anotada en ese momento
function Afectados({ desde, hasta, barberoId }: { desde: string; hasta: string; barberoId: number }) {
  const consulta = new URLSearchParams({ desde, hasta, ...(barberoId && { barberoId: String(barberoId) }) })
  const { datos: turnos, error } = useDatos<Turno[]>(`/panel/bloqueos/afectados?${consulta}`)
  if (error) return <p className="form-error" role="alert">{error}</p>
  if (!turnos?.length) return null
  return (
    <div className="pendientes" role="status">
      <p><strong>{avisoAfectados(turnos.length)}.</strong> Después de bloquear los vas a poder mover o cancelar.</p>
      <p>{turnos.slice(0, 5).map((t) => `${t.cliente} (${fechaCorta(t.inicio)}, ${hora(t.inicio)})`).join(' · ')}{turnos.length > 5 && ' · …'}</p>
    </div>
  )
}

export default Cierres
