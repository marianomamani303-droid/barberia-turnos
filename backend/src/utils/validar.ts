import { ErrorHttp } from './ErrorHttp.ts'

export function objeto(body: unknown): Record<string, unknown> {
  if (typeof body !== 'object' || body === null) throw new ErrorHttp(400, 'Faltan datos')
  return body as Record<string, unknown>
}

// Acepta números o textos numéricos (los que vienen en la URL)
export function entero(valor: unknown, campo: string, min = 1, max = 4_294_967_295): number {
  const numero = typeof valor === 'string' && valor.trim() !== '' ? Number(valor) : valor
  if (typeof numero !== 'number' || !Number.isInteger(numero) || numero < min || numero > max) {
    throw new ErrorHttp(400, `${campo} no es válido`)
  }
  return numero
}

export function texto(valor: unknown, campo: string, min: number, max: number): string {
  const limpio = typeof valor === 'string' ? valor.trim() : ''
  if (limpio.length < min || limpio.length > max) {
    throw new ErrorHttp(400, `${campo} debe tener entre ${min} y ${max} caracteres`)
  }
  return limpio
}

export function booleano(valor: unknown, campo: string): boolean {
  if (typeof valor !== 'boolean') throw new ErrorHttp(400, `${campo} no es válido`)
  return valor
}
