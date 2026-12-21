import { Link } from 'react-router'
import { formatoFecha } from '../../../compartido/fechas'
import { useDatos } from '../../../compartido/hooks'
import type { Catalogo } from '../../../compartido/tipos'
import './pie.css'

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const SEMANA = [1, 2, 3, 4, 5, 6, 0] // empieza el lunes

// [0] → "Lunes a sábado"    [0, 1] → "Martes a sábado"    [0, 3] → "Lunes, martes, jueves..."
function diasAbiertos(cerrados: number[]): string {
  const abiertos = SEMANA.filter((d) => !cerrados.includes(d))
  if (abiertos.length === 0) return ''
  const lugares = abiertos.map((d) => SEMANA.indexOf(d))
  const seguidos = lugares.length > 2 && lugares.at(-1)! - lugares[0] === lugares.length - 1
  const texto = seguidos ? `${DIAS[abiertos[0]]} a ${DIAS[abiertos.at(-1)!]}` : abiertos.map((d) => DIAS[d]).join(', ')
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

// Los datos salen de backend/src/config/barberia.ts
function Pie() {
  const { datos } = useDatos<Catalogo>('/catalogo')
  const reglas = datos?.reglas

  return (
    <footer className="pie">
      <div className="contenedor pie__interior">
        <strong className="pie__marca"><span aria-hidden="true">✂</span> {reglas?.nombre ?? 'Barbería'}</strong>
        {reglas && (
          <div>
            <h2 className="etiqueta">Horarios</h2>
            <p>{diasAbiertos(reglas.diasCerrados)}, de {reglas.apertura} a {reglas.cierre}</p>
            {reglas.fechasCerradas.length > 0 && (
              <p>Cerrado el {reglas.fechasCerradas.slice(0, 3).map((f) => formatoFecha(f, { day: 'numeric', month: 'long' })).join(', ')}</p>
            )}
          </div>
        )}
        {reglas && (reglas.direccion || reglas.telefono) && (
          <div>
            <h2 className="etiqueta">Dónde estamos</h2>
            {reglas.direccion && (
              <p><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(reglas.direccion)}`} target="_blank" rel="noreferrer">{reglas.direccion}</a></p>
            )}
            {reglas.telefono && <p><a href={`tel:${reglas.telefono.replace(/[^\d+]/g, '')}`}>{reglas.telefono}</a></p>}
          </div>
        )}
        <div>
          <h2 className="etiqueta">Tu cuenta</h2>
          <p><Link to="/login">Entrar</Link> · <Link to="/registro">Crear cuenta</Link></p>
        </div>
      </div>
    </footer>
  )
}

export default Pie
