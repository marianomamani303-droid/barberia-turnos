import type { CSSProperties } from 'react'

export interface Punto {
  clave: string
  eje: string      // lo que se lee abajo de la columna
  nombre: string   // lo que se lee en el cartelito y en la tabla
  valor: number
}

interface Props {
  titulo: string
  puntos: Punto[]
  formato: (n: number) => string
  vacio: string
}

// Los números siempre se pueden leer también como tabla
function Tabla({ titulo, puntos, formato }: Omit<Props, 'vacio'>) {
  return (
    <details className="grafico__tabla">
      <summary>Ver como tabla</summary>
      <table aria-label={titulo}>
        <tbody>
          {puntos.map((p) => <tr key={p.clave}><th scope="row">{p.nombre}</th><td>{formato(p.valor)}</td></tr>)}
        </tbody>
      </table>
    </details>
  )
}

export function Columnas({ titulo, puntos, formato, vacio }: Props) {
  const maximo = Math.max(...puntos.map((p) => p.valor), 0)
  const salto = Math.ceil(puntos.length / 11) // para que no se pisen los textos del eje
  return (
    <section className="grafico">
      <h3>{titulo}</h3>
      {maximo === 0 ? <p className="grafico__vacio">{vacio}</p> : (
        <>
          <span className="grafico__maximo">Máximo: {formato(maximo)}</span>
          <div className="columnas">
            {puntos.map((p, i) => (
              <div key={p.clave} className="columna" tabIndex={0} role="img" aria-label={`${p.nombre}: ${formato(p.valor)}`}
                data-lado={i < puntos.length / 4 ? 'inicio' : i >= (puntos.length * 3) / 4 ? 'fin' : undefined}
                style={{ '--alto': p.valor / maximo, '--i': i } as CSSProperties}>
                <span className="columna__zona"><span className="columna__barra" /></span>
                <span className="columna__eje">{i % salto === 0 ? p.eje : '\u00a0'}</span>
                <span className="columna__cartel"><strong>{formato(p.valor)}</strong>{p.nombre}</span>
              </div>
            ))}
          </div>
          <Tabla titulo={titulo} puntos={puntos} formato={formato} />
        </>
      )}
    </section>
  )
}

// Barras horizontales con el valor escrito al lado
export function Ranking({ titulo, filas, vacio }: {
  titulo: string
  filas: { nombre: string; valor: number; texto: string }[]
  vacio: string
}) {
  const maximo = Math.max(...filas.map((f) => f.valor), 1)
  return (
    <section className="grafico">
      <h3>{titulo}</h3>
      {filas.length === 0 ? <p className="grafico__vacio">{vacio}</p> : (
        <ol className="ranking" role="list">
          {filas.map((f, i) => (
            <li key={f.nombre} style={{ '--ancho': f.valor / maximo, '--i': i } as CSSProperties}>
              <span className="ranking__texto"><strong>{f.nombre}</strong><span>{f.texto}</span></span>
              <span className="ranking__barra" />
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
