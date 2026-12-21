import { barberia } from '../config/barberia.ts'

// Las fechas de los turnos son textos en hora de la barbería:
//   fecha  → "2026-12-21"      momento → "2026-12-21T18:30"
// Así un turno de las 18:30 es siempre 18:30, sin importar dónde corra el servidor.
// Al ser textos con este formato, también se pueden comparar con < y >.

const MINUTO = 60_000

// "sv-SE" formatea como 2026-12-21 18:30:00
export function ahora(): string {
  return new Date()
    .toLocaleString('sv-SE', { timeZone: barberia.zonaHoraria })
    .slice(0, 16)
    .replace(' ', 'T')
}

export const hoy = (): string => ahora().slice(0, 10)

export function sumarMinutos(momento: string, minutos: number): string {
  return new Date(Date.parse(`${momento}Z`) + minutos * MINUTO).toISOString().slice(0, 16)
}

export function sumarDias(fecha: string, dias: number): string {
  return sumarMinutos(`${fecha}T00:00`, dias * 24 * 60).slice(0, 10)
}

// 0 = domingo ... 6 = sábado
export const diaSemana = (fecha: string): number => new Date(`${fecha}T00:00Z`).getUTCDay()

// Rechaza también fechas que no existen, como 2026-02-31
export function esFecha(valor: unknown): valor is string {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false
  const fecha = new Date(`${valor}T00:00Z`)
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().startsWith(valor)
}

export function esMomento(valor: unknown): valor is string {
  return (
    typeof valor === 'string' &&
    /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(valor) &&
    esFecha(valor.slice(0, 10))
  )
}
