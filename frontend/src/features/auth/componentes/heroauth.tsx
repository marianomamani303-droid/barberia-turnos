import { Link } from 'react-router'
import './heroauth.css'

type Alternativa = {
  pregunta: string // "¿Ya tenés cuenta?"
  texto: string    // "Iniciá sesión"
  to: string       // "/login"
}

type HeroAuthProps = {
  titulo: string
  resaltado?: string      // parte del título en rojo, abajo
  bajada: string
  etiqueta?: string
  beneficios?: string[]
  alternativa: Alternativa
}

function HeroAuth({
  titulo,
  resaltado,
  bajada,
  etiqueta = 'Barbería · Turnos online',
  beneficios = [],
  alternativa,
}: HeroAuthProps) {
  return (
    <header className="hero-auth">
      <Link to="/" className="hero-auth__volver">
        <span aria-hidden="true">←</span> Volver al inicio
      </Link>

      <div className="hero-auth__contenido">
        <span className="etiqueta">{etiqueta}</span>

        <h1 className="hero-auth__titulo">
          {titulo}
          {resaltado && <span className="hero-auth__resaltado">{resaltado}</span>}
        </h1>

        <p className="hero-auth__bajada">{bajada}</p>

        {beneficios.length > 0 && (
          <ul className="hero-auth__beneficios" role="list">
            {beneficios.map((beneficio) => (
              <li key={beneficio}>{beneficio}</li>
            ))}
          </ul>
        )}
      </div>

      <p className="hero-auth__alternativa">
        {alternativa.pregunta}{' '}
        <Link to={alternativa.to}>
          {alternativa.texto} <span aria-hidden="true">→</span>
        </Link>
      </p>

      <span className="hero-auth__tijera" aria-hidden="true">✂</span>
      <span className="hero-auth__poste" aria-hidden="true" />
    </header>
  )
}

export default HeroAuth
