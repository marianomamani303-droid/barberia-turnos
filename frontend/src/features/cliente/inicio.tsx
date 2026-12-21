import { Link } from 'react-router'
import { faltan, fechaLarga, hora } from '../../compartido/fechas'
import { precio } from '../../compartido/formato'
import { useAhora, useDatos } from '../../compartido/hooks'
import type { Catalogo, Turno } from '../../compartido/tipos'
import { useSesion } from '../auth/sesion'
import Cargando from '../dashboard/cargando'
import { Dato, Encabezado, Problema } from '../dashboard/piezas'
import Ticket from '../dashboard/ticket'
import AccionesTurno from './accionesturno'

// El valor que más se repite
function favorito(valores: string[]): string | undefined {
  const veces = new Map<string, number>()
  for (const v of valores) veces.set(v, (veces.get(v) ?? 0) + 1)
  return [...veces].sort((a, b) => b[1] - a[1])[0]?.[0]
}

function InicioCliente() {
  const { usuario } = useSesion()
  const momento = useAhora()
  const { datos: turnos, error, recargar } = useDatos<Turno[]>('/turnos/mios')
  const { datos: catalogo, error: errorCatalogo, recargar: recargarCatalogo } = useDatos<Catalogo>('/catalogo')

  if (error || errorCatalogo) {
    return <Problema mensaje={error || errorCatalogo} reintentar={() => { void recargar(); void recargarCatalogo() }} />
  }
  if (!turnos || !catalogo) return <Cargando />

  const proximos = turnos.filter((t) => t.estado === 'confirmado' && t.fin > momento).reverse()
  const [siguiente, ...otros] = proximos
  const visitas = turnos.filter((t) => t.estado === 'completado')
  const ultima = visitas[0]
  const repetible =
    ultima &&
    catalogo.servicios.some((s) => s.id === ultima.servicioId) &&
    catalogo.barberos.some((b) => b.id === ultima.barberoId)

  return (
    <>
      <Encabezado etiqueta="Mi cuenta" titulo={`Hola, ${usuario?.nombre.split(' ')[0]}`}>
        <Link to="/mi-cuenta/reservar" className="boton">
          Reservar turno <span className="boton__flecha" aria-hidden="true">→</span>
        </Link>
      </Encabezado>

      {siguiente ? (
        <section className="proximo">
          <Ticket
            numero={siguiente.id}
            inicio={siguiente.inicio}
            datos={[
              ['Barbero', siguiente.barbero],
              ['Servicio', siguiente.servicio],
              ['Precio', precio(siguiente.precio)],
            ]}
            pie="Presentá este ticket"
            sello="Confirmado"
          />
          <div className="proximo__texto">
            <span className="etiqueta">Tu próximo turno</span>
            <h2>{siguiente.inicio <= momento ? 'Es ahora' : `Es ${faltan(siguiente.inicio, momento)}`}</h2>
            <p>
              Te espera <strong>{siguiente.barbero}</strong> el {fechaLarga(siguiente.inicio)} a
              las {hora(siguiente.inicio)}.
            </p>
            <AccionesTurno key={siguiente.id} turno={siguiente} reglas={catalogo.reglas} alCambiar={recargar} />
          </div>
        </section>
      ) : (
        <section className="vacio vacio--grande">
          <span className="vacio__tijera" aria-hidden="true">✂</span>
          <h3>No tenés turnos reservados</h3>
          <p>Elegí servicio, barbero y horario. Son menos de un minuto.</p>
          <Link to="/mi-cuenta/reservar" className="boton">Reservar ahora</Link>
        </section>
      )}

      {repetible && (
        <Link className="repetir" to={`/mi-cuenta/reservar?servicio=${ultima.servicioId}&barbero=${ultima.barberoId}`}>
          <span><strong>¿Lo de siempre?</strong> {ultima.servicio} con {ultima.barbero}</span>
          <span className="repetir__flecha" aria-hidden="true">→</span>
        </Link>
      )}

      {otros.length > 0 && (
        <section className="bloque">
          <h3>También tenés</h3>
          <ul className="lista" role="list">
            {otros.map((t) => (
              <li key={t.id} className="fila">
                <time className="fila__hora" dateTime={t.inicio}>{hora(t.inicio)}</time>
                <span className="fila__texto">
                  <strong>{t.servicio} con {t.barbero}</strong>
                  <small>{fechaLarga(t.inicio)}</small>
                </span>
                <AccionesTurno turno={t} reglas={catalogo.reglas} alCambiar={recargar} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {visitas.length > 0 && (
        <section className="datos">
          <Dato titulo="Visitas" valor={visitas.length} detalle={`La última: ${fechaLarga(ultima.inicio)}`} />
          <Dato titulo="Invertido en tu pelo" valor={visitas.reduce((s, t) => s + t.precio, 0)} formato={precio} />
          <article className="dato">
            <span className="dato__titulo">Tu barbero</span>
            <strong className="dato__valor">{favorito(visitas.map((t) => t.barbero))}</strong>
            <span className="dato__detalle">Lo que más pedís: {favorito(visitas.map((t) => t.servicio))}</span>
          </article>
        </section>
      )}
    </>
  )
}

export default InicioCliente
