import { useCallback, useEffect, useRef, useState } from 'react'
import { pedir } from './api'
import { ahora } from './fechas'

// Trae datos de la API. "recargar" los vuelve a pedir sin borrar lo que se ve.
export function useDatos<T>(ruta: string) {
  const [estado, setEstado] = useState<{ ruta: string; datos: T | null; error: string }>({
    ruta, datos: null, error: '',
  })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let vigente = true // si llega tarde una respuesta vieja, se ignora
    pedir<T>(ruta).then(
      (datos) => vigente && setEstado({ ruta, datos, error: '' }),
      (e: Error) => vigente && setEstado((previo) => ({
        ruta,
        datos: previo.ruta === ruta ? previo.datos : null,
        error: e.message,
      })),
    )
    return () => { vigente = false }
  }, [ruta, version])

  const recargar = useCallback(() => setVersion((v) => v + 1), [])
  const actual = estado.ruta === ruta
  return { datos: actual ? estado.datos : null, error: actual ? estado.error : '', recargar }
}

// La hora de la barbería, siempre actualizada
export function useAhora(): string {
  const [momento, setMomento] = useState(ahora)
  useEffect(() => {
    const reloj = setInterval(() => setMomento(ahora()), 10_000)
    return () => clearInterval(reloj)
  }, [])
  return momento
}

// Número que sube animado hasta su valor
export function useConteo(valor: number, duracion = 700): number {
  const [visible, setVisible] = useState(0)
  const actual = useRef(0)
  useEffect(() => {
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
    const desde = actual.current
    const comienzo = performance.now()
    let cuadro = 0
    const paso = (t: number) => {
      const avance = quieto ? 1 : Math.min(1, Math.max(0, (t - comienzo) / duracion))
      actual.current = Math.round(desde + (valor - desde) * (1 - (1 - avance) ** 3))
      setVisible(actual.current)
      if (avance < 1) cuadro = requestAnimationFrame(paso)
    }
    cuadro = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(cuadro)
  }, [valor, duracion])
  return visible
}
