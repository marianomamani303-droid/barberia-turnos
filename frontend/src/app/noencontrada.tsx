import { Link } from 'react-router'
import '../features/dashboard/dashboard.css'

function NoEncontrada() {
  return (
    <main className="contenedor pantalla-suelta">
      <span className="vacio__tijera" aria-hidden="true">✂</span>
      <h1>Acá no hay nada</h1>
      <p>Esa página no existe o cambió de lugar.</p>
      <Link to="/" className="boton">Volver al inicio</Link>
    </main>
  )
}

export default NoEncontrada
