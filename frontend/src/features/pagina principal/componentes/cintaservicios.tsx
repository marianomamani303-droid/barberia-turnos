import './cintaservicios.css'

const palabras = ['Corte clásico', 'Degradé', 'Barba', 'Perfilado', 'Cejas', 'Lavado', 'Navaja']

function CintaServicios() {
  // La lista se repite dos veces para que la cinta gire sin cortes
  const items = [...palabras, ...palabras]

  return (
    <div className="cinta" aria-hidden="true">
      <div className="cinta__pista">
        {items.map((palabra, i) => (
          <span key={i} className="cinta__item">
            {palabra}
            <span className="cinta__tijera">✂</span>
          </span>
        ))}
      </div>
    </div>
  )
}

export default CintaServicios
