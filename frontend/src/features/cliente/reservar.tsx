import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { pedir } from '../../compartido/api'
import { fechaLarga, hora } from '../../compartido/fechas'
import { precio } from '../../compartido/formato'
import { useDatos } from '../../compartido/hooks'
import type { Catalogo, Turno } from '../../compartido/tipos'
import { avisar } from '../dashboard/avisar'
import Cargando from '../dashboard/cargando'
import { Encabezado, Problema } from '../dashboard/piezas'
import SelectorHorario from '../dashboard/selectorhorario'
import Ticket from '../dashboard/ticket'
import { descargarCalendario } from './calendario'

const PASOS = [
  { nombre: 'Servicio', pregunta: '¿Qué te vas a hacer?' },
  { nombre: 'Barbero', pregunta: '¿Con quién?' },
  { nombre: 'Día y hora', pregunta: '¿Cuándo venís?' },
]

function Reservar() {
  const { datos: catalogo, error, recargar } = useDatos<Catalogo>('/catalogo')
  const [parametros] = useSearchParams() // "¿Lo de siempre?" llega con todo elegido
  const [servicioId, setServicioId] = useState(Number(parametros.get('servicio')))
  const [barberoId, setBarberoId] = useState(Number(parametros.get('barbero')))
  const [inicio, setInicio] = useState('')
  const [paso, setPaso] = useState(servicioId && barberoId ? 2 : 0)
  const [intento, setIntento] = useState(0)
  const [guardando, setGuardando] = useState(false)
  const [reservado, setReservado] = useState<Turno | null>(null)

  const resumen = useRef<HTMLElement>(null)

  if (error) return <Problema mensaje={error} reintentar={recargar} />
  if (!catalogo) return <Cargando />

  const servicio = catalogo.servicios.find((s) => s.id === servicioId)
  const barbero = catalogo.barberos.find((b) => b.id === barberoId)
  const habilitado = [true, !!servicio, !!servicio && !!barbero]
  const pasoVisible = habilitado[paso] ? paso : 0

  // En el celular el botón queda más abajo: al elegir la hora te lleva hasta él
  const elegirHora = (nuevo: string) => {
    setInicio(nuevo)
    if (nuevo && matchMedia('(max-width: 1000px)').matches) resumen.current?.scrollIntoView({ block: 'end' })
  }

  const confirmar = async () => {
    setGuardando(true)
    try {
      setReservado(await pedir<Turno>('/turnos', 'POST', { servicioId, barberoId, inicio }))
    } catch (e) {
      avisar((e as Error).message, 'error')
      setInicio('')
      setIntento((n) => n + 1) // vuelve a pedir los horarios libres
    } finally {
      setGuardando(false)
    }
  }

  if (reservado) {
    return (
      <section className="listo">
        <Ticket
          numero={reservado.id}
          inicio={reservado.inicio}
          datos={[['Barbero', reservado.barbero], ['Servicio', reservado.servicio], ['Precio', precio(reservado.precio)]]}
          pie="Presentá este ticket"
          sello="Confirmado"
        />
        <div className="proximo__texto">
          <span className="etiqueta">Turno reservado</span>
          <h1 className="listo__titulo">Te esperamos</h1>
          <p>{fechaLarga(reservado.inicio)} a las {hora(reservado.inicio)}, con {reservado.barbero}.</p>
          <div className="acciones">
            <button type="button" className="boton" onClick={() => descargarCalendario(reservado)}>Agregar al calendario</button>
            <Link to="/mi-cuenta" className="boton boton--secundario">Ver mis turnos</Link>
          </div>
        </div>
      </section>
    )
  }

  return (
    <>
      <Encabezado etiqueta={`Reservar · Paso ${pasoVisible + 1} de 3`} titulo={PASOS[pasoVisible].pregunta} />

      <ol className="etapas" role="list">
        {PASOS.map(({ nombre }, i) => (
          <li key={nombre}>
            <button
              type="button"
              className="etapa"
              aria-current={i === pasoVisible ? 'step' : undefined}
              data-hecha={i < pasoVisible || undefined}
              disabled={!habilitado[i]}
              onClick={() => setPaso(i)}
            >
              <span className="etapa__numero">{i < pasoVisible ? '✓' : i + 1}</span> {nombre}
            </button>
          </li>
        ))}
      </ol>

      <div className="reservar">
        <div key={pasoVisible} className="reservar__paso">
          {pasoVisible === 0 && (
            <div className="opciones">
              {catalogo.servicios.map((s) => (
                <button key={s.id} type="button" className="opcion" aria-pressed={s.id === servicioId}
                  onClick={() => { setServicioId(s.id); setInicio(''); setPaso(1) }}>
                  <strong>{s.nombre}</strong>
                  <span className="opcion__pie"><span>{s.duracion} min</span><b>{precio(s.precio)}</b></span>
                </button>
              ))}
              {catalogo.servicios.length === 0 && <p className="vacio">Todavía no hay servicios cargados.</p>}
            </div>
          )}

          {pasoVisible === 1 && (
            <div className="opciones">
              {catalogo.barberos.map((b) => (
                <button key={b.id} type="button" className="opcion opcion--barbero" aria-pressed={b.id === barberoId}
                  onClick={() => { setBarberoId(b.id); setInicio(''); setPaso(2) }}>
                  <span className="opcion__inicial" aria-hidden="true">{b.nombre.charAt(0)}</span>
                  <span><strong>{b.nombre}</strong><small>{b.especialidad}</small></span>
                </button>
              ))}
              {catalogo.barberos.length === 0 && <p className="vacio">No hay barberos disponibles por ahora.</p>}
            </div>
          )}

          {pasoVisible === 2 && (
            <SelectorHorario key={intento} reglas={catalogo.reglas}
              consulta={`barberoId=${barberoId}&servicioId=${servicioId}`} elegido={inicio} elegir={elegirHora} />
          )}
        </div>

        <aside ref={resumen} className="reservar__resumen">
          <Ticket
            inicio={inicio || undefined}
            datos={[
              ['Servicio', servicio?.nombre],
              ['Barbero', barbero?.nombre],
              ['Precio', servicio && precio(servicio.precio)],
            ]}
            pie={servicio ? `Dura ${servicio.duracion} min` : 'Armá tu turno'}
          />
          <button type="button" className="boton" disabled={!inicio || guardando} onClick={confirmar}>
            {guardando ? 'Reservando…' : inicio ? `Confirmar a las ${hora(inicio)}` : `Falta elegir ${!servicio ? 'el servicio' : !barbero ? 'el barbero' : 'el horario'}`}
          </button>
          <small className="suave">Podés cancelarlo hasta {catalogo.reglas.horasParaCancelar} horas antes.</small>
        </aside>
      </div>
    </>
  )
}

export default Reservar
