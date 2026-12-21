import { precio } from '../../../compartido/formato'
import { useDatos } from '../../../compartido/hooks'
import type { Catalogo } from '../../../compartido/tipos'
import './servicios.css'

// Los servicios y precios se editan desde el panel del jefe
function Servicios() {
  const { datos, error } = useDatos<Catalogo>('/catalogo')

  return (
    <section className="servicios">
      <div className="contenedor servicios__interior">
        <div className="servicios__encabezado">
          <span className="etiqueta">La carta</span>
          <h2>Servicios</h2>
          <p>{error ? 'No pudimos cargar los precios. Probá de nuevo en un rato.' : 'Elegís el servicio cuando reservás tu turno.'}</p>
        </div>

        <ul className="servicios__lista" role="list">
          {datos?.servicios.map((servicio) => (
            <li key={servicio.id} className="servicio">
              <span className="servicio__nombre">{servicio.nombre}</span>
              <span className="servicio__puntos" aria-hidden="true" />
              <span className="servicio__duracion">{servicio.duracion} min</span>
              <span className="servicio__precio">{precio(servicio.precio)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export default Servicios
