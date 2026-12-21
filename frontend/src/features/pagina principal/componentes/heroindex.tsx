import { Link } from 'react-router'
import { diaSemana, formatoFecha, hoy, sumarDias } from '../../../compartido/fechas'
import { inicioDe, useSesion } from '../../auth/sesion'
import './heroindex.css'

// El ticket de muestra siempre es para el próximo viernes: "vie 25 · dic"
function proximoViernes(): string {
  const viernes = sumarDias(hoy(), (5 - diaSemana(hoy()) + 7) % 7 || 7)
  const parte = (opciones: Intl.DateTimeFormatOptions) => formatoFecha(viernes, opciones).replace('.', '')
  return `${parte({ weekday: 'short' })} ${parte({ day: 'numeric' })} · ${parte({ month: 'short' })}`
}

function HeroIndex() {
  const { usuario } = useSesion()

  return (
    <section className="hero">
      <div className="contenedor hero__grilla">
        <div className="hero__texto">
          <span className="etiqueta">Barbería · Turnos online</span>

          <h1 className="hero__titulo">
            Tu corte, <span className="hero__resaltado">a tu hora.</span>
          </h1>

          <p className="hero__bajada">
            Reservá en segundos, elegí a tu barbero y olvidate de esperar.
            Todos tus turnos quedan a mano en tu cuenta.
          </p>

          <div className="hero__acciones">
            {usuario?.rol === 'admin' ? (
              <Link to={inicioDe(usuario.rol)} className="boton">
                Ir a mi panel <span className="boton__flecha" aria-hidden="true">→</span>
              </Link>
            ) : (
              <>
                <Link to={usuario ? '/mi-cuenta/reservar' : '/registro'} className="boton">
                  Reservá tu turno <span className="boton__flecha" aria-hidden="true">→</span>
                </Link>
                <Link to={usuario ? '/mi-cuenta' : '/login'} className="boton boton--secundario">
                  {usuario ? 'Ver mis turnos' : 'Ya tengo cuenta'}
                </Link>
              </>
            )}
          </div>

          <ul className="hero__ventajas" role="list">
            <li>Sin filas</li>
            <li>Elegís barbero</li>
            <li>Cancelás desde tu cuenta</li>
          </ul>
        </div>

        <div className="hero__visual">
          <article className="ticket" aria-label="Ejemplo de turno reservado">
            <header className="ticket__cabecera">
              <span className="etiqueta">Turno</span>
              <span className="ticket__numero">N° 0042</span>
            </header>

            <time className="ticket__hora" dateTime="18:30">18:30</time>
            <p className="ticket__fecha">{proximoViernes()}</p>

            <dl className="ticket__datos">
              <div>
                <dt>Barbero</dt>
                <dd>Nico</dd>
              </div>
              <div>
                <dt>Servicio</dt>
                <dd>Corte + barba</dd>
              </div>
              <div>
                <dt>Duración</dt>
                <dd>45 min</dd>
              </div>
            </dl>

            <div className="ticket__corte" aria-hidden="true" />

            <footer className="ticket__pie">
              <div className="ticket__barras" aria-hidden="true" />
              <span>Presentá este ticket</span>
            </footer>

            <span className="ticket__sello">Confirmado</span>
          </article>
        </div>
      </div>
    </section>
  )
}

export default HeroIndex
