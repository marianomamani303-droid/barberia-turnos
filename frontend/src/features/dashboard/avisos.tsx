import { useEffect, useState } from 'react'
import { EVENTO_AVISO, type Aviso } from './avisar'

function Avisos() {
  const [aviso, setAviso] = useState<(Aviso & { id: number }) | null>(null)

  useEffect(() => {
    let reloj = 0
    const mostrar = (e: Event) => {
      clearTimeout(reloj)
      setAviso({ ...(e as CustomEvent<Aviso>).detail, id: Date.now() })
      reloj = window.setTimeout(() => setAviso(null), 4500)
    }
    window.addEventListener(EVENTO_AVISO, mostrar)
    return () => {
      clearTimeout(reloj)
      window.removeEventListener(EVENTO_AVISO, mostrar)
    }
  }, [])

  return (
    <div className="avisos" role="status">
      {aviso && (
        <p key={aviso.id} className={`aviso aviso--${aviso.tipo}`}>
          <span aria-hidden="true">{aviso.tipo === 'exito' ? '✓' : '!'}</span> {aviso.texto}
        </p>
      )}
    </div>
  )
}

export default Avisos
