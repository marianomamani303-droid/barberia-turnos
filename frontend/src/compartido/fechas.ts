// Mismas reglas que backend/src/utils/fechas.ts: los turnos son textos en
// hora de la barbería ("2026-12-21T18:30") y se comparan como texto.
const ZONA = 'America/Argentina/Buenos_Aires'
const MINUTO = 60_000

export const ahora = (): string =>
  new Date().toLocaleString('sv-SE', { timeZone: ZONA }).slice(0, 16).replace(' ', 'T')

export const hoy = (): string => ahora().slice(0, 10)
export const hora = (momento: string): string => momento.slice(11, 16)

const comoFecha = (texto: string) => new Date(texto.length === 10 ? `${texto}T00:00Z` : `${texto}Z`)

export const esFecha = (texto: string | null): texto is string =>
  !!texto && /^\d{4}-\d{2}-\d{2}$/.test(texto) && !Number.isNaN(comoFecha(texto).getTime())

export const sumarDias = (fecha: string, dias: number): string =>
  new Date(comoFecha(fecha).getTime() + dias * 1440 * MINUTO).toISOString().slice(0, 10)

export const minutosEntre = (desde: string, hasta: string): number =>
  (comoFecha(hasta).getTime() - comoFecha(desde).getTime()) / MINUTO

export const diaSemana = (fecha: string): number => comoFecha(fecha).getUTCDay()

export function formatoFecha(texto: string, opciones: Intl.DateTimeFormatOptions): string {
  return comoFecha(texto).toLocaleDateString('es-AR', { ...opciones, timeZone: 'UTC' })
}

export const fechaLarga = (texto: string): string =>
  formatoFecha(texto, { weekday: 'long', day: 'numeric', month: 'long' })

export const fechaCorta = (texto: string): string =>
  formatoFecha(texto, { weekday: 'short', day: 'numeric', month: 'short' })

// "Hoy", "Mañana" o "Viernes, 25 de diciembre"
export function nombreDia(fecha: string): string {
  if (fecha === hoy()) return 'Hoy'
  if (fecha === sumarDias(hoy(), 1)) return 'Mañana'
  if (fecha === sumarDias(hoy(), -1)) return 'Ayer'
  const largo = fechaLarga(fecha)
  return largo.charAt(0).toUpperCase() + largo.slice(1)
}

// "en 2 días", "en 3 h 20 min", "ahora"
export function faltan(inicio: string, desde: string): string {
  const minutos = minutosEntre(desde, inicio)
  if (minutos <= 0) return 'ahora'
  if (minutos < 60) return `en ${minutos} min`
  if (minutos < 1440) {
    const resto = minutos % 60
    return `en ${Math.floor(minutos / 60)} h${resto ? ` ${resto} min` : ''}`
  }
  const dias = Math.round(minutosEntre(desde.slice(0, 10), inicio.slice(0, 10)) / 1440)
  return dias === 1 ? 'mañana' : `en ${dias} días`
}
