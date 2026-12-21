const pesos = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
})
export const precio = (valor: number): string => pesos.format(valor)

export const plural = (n: number, uno: string, varios: string): string => `${n} ${n === 1 ? uno : varios}`

// Para buscar sin que importen tildes ni mayúsculas: "José" → "jose"
export const simplificar = (texto: string): string =>
  texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
