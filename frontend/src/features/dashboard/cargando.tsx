import './dashboard.css'

function Cargando({ pantalla = false }: { pantalla?: boolean }) {
  return (
    <div className={`cargando ${pantalla ? 'cargando--pantalla' : ''}`} role="status">
      <span className="cargando__poste" aria-hidden="true" />
      <span className="sr-only">Cargando…</span>
    </div>
  )
}

export default Cargando
