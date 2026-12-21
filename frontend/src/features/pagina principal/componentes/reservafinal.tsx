import { Link } from 'react-router'
import { useSesion } from '../../auth/sesion'
import './reservafinal.css'

function ReservaFinal() {
  const { usuario } = useSesion()

  return (
    <section className="reserva">
      <div className="contenedor reserva__interior">
        <h2 className="reserva__titulo">
          ¿Te toca? <br />
          Reservá ahora.
        </h2>

        <div className="reserva__acciones">
          <p>Elegí tu horario antes de que lo agarre otro.</p>
          <Link to={usuario ? '/mi-cuenta/reservar' : '/registro'} className="boton boton--invertido">
            Quiero mi turno <span className="boton__flecha" aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  )
}

export default ReservaFinal
